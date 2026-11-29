package com.apethor.micmini;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTrack;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.SystemClock;
import android.util.Log;

import java.io.ByteArrayInputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.EOFException;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * MicMini — captures the microphone and serves raw PCM over TCP (the phone is the server).
 * Mic output uses raw mono PCM16LE at {@link #SAMPLE_RATE} Hz. For a spoken reply,
 * the client sends a four-byte big-endian PCM byte count followed by the same PCM format.
 * The high bit marks a short cue, during which microphone capture remains audible.
 * A header of Integer.MIN_VALUE introduces a length-prefixed UTF-8 panel event.
 * A client just does connect(ip, {@link #PORT}) and reads the byte stream.
 * Recording runs only while a client is connected (saves battery).
 *
 * NOTE: the stream is unauthenticated and unencrypted — intended for a trusted LAN.
 * Set {@link #BIND_LOOPBACK} to true to listen on 127.0.0.1 only (use with `adb forward`).
 */
public class MicService extends Service {
    public static final String TAG = "MicMini";
    public static final int PORT = 6000;
    public static final int SAMPLE_RATE = 16000;   // Hz. Fixed wire contract — if you change it,
                                                   // change the client too (raw stream has no header).
    private static final int MAX_REPLY_BYTES = SAMPLE_RATE * 2 * 180;
    private static final int MAX_TABLET_PANEL_BYTES = 6 * 1024 * 1024;
    private static final int CHUNK = 1280;         // 40 ms @16k mono s16le -> low latency

    // false = listen on all interfaces (LAN use). true = 127.0.0.1 only (use with `adb forward`).
    private static final boolean BIND_LOOPBACK = true;

    private volatile boolean running = false;
    private volatile ServerSocket server;
    private volatile Socket currentClient;
    private Thread worker;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (!running) {
            running = true;
            startForeground(1, buildNotification());
            worker = new Thread(this::serverLoop, "micmini-server");
            worker.start();
        }
        return START_NOT_STICKY;
    }

    private Notification buildNotification() {
        String chId = "micmini";
        String text = "点按打开语音反馈面板";
        PendingIntent controls = PendingIntent.getActivity(this, 0,
                new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
                PendingIntent.FLAG_IMMUTABLE);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(
                    chId, "MicMini", NotificationManager.IMPORTANCE_LOW);
            ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE))
                    .createNotificationChannel(ch);
            return new Notification.Builder(this, chId)
                    .setContentTitle("贾维斯").setContentText(text)
                    .setContentIntent(controls).setOngoing(true)
                    .setSmallIcon(android.R.drawable.ic_btn_speak_now).build();
        } else {
            return new Notification.Builder(this)
                    .setContentTitle("贾维斯").setContentText(text)
                    .setContentIntent(controls).setOngoing(true)
                    .setSmallIcon(android.R.drawable.ic_btn_speak_now).build();
        }
    }

    private void serverLoop() {
        try {
            InetAddress bindAddr = BIND_LOOPBACK ? InetAddress.getLoopbackAddress() : null; // null = all
            server = new ServerSocket();
            server.setReuseAddress(true);
            server.bind(new InetSocketAddress(bindAddr, PORT));
            Log.i(TAG, "listening on " + (BIND_LOOPBACK ? "127.0.0.1:" : "0.0.0.0:") + PORT
                    + "  " + SAMPLE_RATE + "Hz mono s16le");
            // One client at a time: while streaming to a client, further connections wait in the
            // OS accept backlog and are served after the current one disconnects.
            while (running) {
                Socket sock = server.accept();
                currentClient = sock;
                int connectionId = PanelFeed.connection(true);
                Log.i(TAG, "client connected: " + sock.getRemoteSocketAddress());
                try {
                    sock.setTcpNoDelay(true);
                    streamTo(sock, connectionId);
                } catch (Exception e) {
                    Log.w(TAG, "client ended: " + e);
                } finally {
                    PanelFeed.connection(false);
                    currentClient = null;
                    try { sock.close(); } catch (Exception ignore) {}
                }
            }
        } catch (Exception e) {
            if (running) Log.e(TAG, "server error", e);   // expected when closed on shutdown
        } finally {
            closeServer();
        }
    }

    private void streamTo(Socket sock, int connectionId) throws Exception {
        int minBuf = AudioRecord.getMinBufferSize(SAMPLE_RATE,
                AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
        if (minBuf <= 0) minBuf = 4096;
        int recBuf = Math.max(minBuf, 8192);
        AudioRecord rec = new AudioRecord(MediaRecorder.AudioSource.MIC, SAMPLE_RATE,
                AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, recBuf);
        if (rec.getState() != AudioRecord.STATE_INITIALIZED) {
            rec.release();
            // Keep the wire format fixed: rather than silently changing the rate (which would
            // change pitch for the client), fail loudly. 16 kHz is widely supported; if a device
            // does not support it, change SAMPLE_RATE here and in the client.
            Log.e(TAG, "AudioRecord init failed @" + SAMPLE_RATE + "Hz (device may not support it)");
            throw new Exception("AudioRecord init failed @" + SAMPLE_RATE + "Hz");
        }
        byte[] buf = new byte[CHUNK];
        byte[] silence = new byte[CHUNK];
        AtomicBoolean playingReply = new AtomicBoolean();
        boolean tablet = getResources().getConfiguration().smallestScreenWidthDp >= 600;
        DataOutputStream out = new DataOutputStream(sock.getOutputStream());
        PowerManager power = (PowerManager) getSystemService(POWER_SERVICE);
        PowerManager.WakeLock wakeLock = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,
                "Mix3Voice:USB microphone");
        wakeLock.acquire();
        try {
            rec.startRecording();
            if (tablet) out.writeInt(0x4a565032); // JVP2, followed by typed audio or control frames.
            new Thread(() -> receiveReplies(sock, playingReply, connectionId, tablet), "mix3-replies").start();
            while (running && !sock.isClosed()) {
                int n = rec.read(buf, 0, buf.length);
                if (n < 0) break;
                if (n > 0) {
                    if (tablet) out.writeInt(n);
                    out.write(playingReply.get() ? silence : buf, 0, n);
                }
                if (tablet) {
                    String supplement = PanelFeed.takeSupplement(connectionId);
                    if (!supplement.isEmpty()) {
                        byte[] message = supplement.getBytes(StandardCharsets.UTF_8);
                        out.writeInt(Integer.MIN_VALUE | message.length);
                        out.write(message);
                    }
                }
            }
            out.flush();
        } finally {
            try { rec.stop(); } catch (Exception ignore) {}
            rec.release();
            wakeLock.release();
        }
    }

    private void receiveReplies(Socket socket, AtomicBoolean playingReply, int connectionId, boolean tablet) {
        ThreadPoolExecutor player = new ThreadPoolExecutor(1, 1, 0, TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(2), task -> new Thread(task, "mix3-playback"));
        try {
            DataInputStream input = new DataInputStream(socket.getInputStream());
            while (running && !socket.isClosed()) {
                int header = input.readInt();
                if (header == Integer.MIN_VALUE) {
                    int size = input.readInt();
                    if (size <= 0 || size > (tablet ? MAX_TABLET_PANEL_BYTES : 8192)) {
                        throw new IOException("Invalid panel frame length");
                    }
                    byte[] payload = new byte[size];
                    input.readFully(payload);
                    try {
                        JSONObject event = new JSONObject(new String(payload, StandardCharsets.UTF_8));
                        PanelFeed.accept(event.getString("event"), event.optString("value"));
                    } catch (JSONException error) {
                        Log.w(TAG, "Invalid panel event", error);
                    }
                    continue;
                }
                boolean cue = header < 0;
                int length = header & Integer.MAX_VALUE;
                if (length <= 0 || length > MAX_REPLY_BYTES || (length & 1) != 0
                        || (cue && length > SAMPLE_RATE * 2)) {
                    throw new IOException("Invalid reply PCM length");
                }
                byte[] pcm = new byte[length];
                input.readFully(pcm);
                if (!cue) PanelFeed.speechQueued(connectionId);
                player.execute(() -> {
                    playingReply.set(!cue);
                    try {
                        playReply(new DataInputStream(new ByteArrayInputStream(pcm)), length, socket);
                    } catch (IOException | RuntimeException error) {
                        if (!socket.isClosed()) Log.w(TAG, "Reply playback failed", error);
                    } finally {
                        playingReply.set(false);
                        if (!cue) PanelFeed.speechFinished(connectionId);
                    }
                });
            }
        } catch (EOFException ignored) {
            // The Windows listener disconnected.
        } catch (IOException | RuntimeException error) {
            if (running && !socket.isClosed()) Log.w(TAG, "Reply playback failed", error);
        } finally {
            try { socket.close(); } catch (IOException ignored) {}
            player.shutdownNow();
        }
    }

    private void playReply(DataInputStream input, int length, Socket socket) throws IOException {
        AudioManager manager = (AudioManager) getSystemService(AUDIO_SERVICE);
        AudioFormat format = new AudioFormat.Builder()
                .setSampleRate(SAMPLE_RATE)
                .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                .build();
        int minimum = AudioTrack.getMinBufferSize(SAMPLE_RATE,
                AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT);
        AudioTrack track = new AudioTrack.Builder()
                .setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                .setAudioFormat(format)
                .setTransferMode(AudioTrack.MODE_STREAM)
                .setBufferSizeInBytes(Math.max(minimum, CHUNK * 4))
                .build();
        try {
            for (AudioDeviceInfo device : manager.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
                if (device.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) {
                    track.setPreferredDevice(device);
                    break;
                }
            }
            track.play();
            int remaining = length;
            byte[] pcm = new byte[CHUNK * 4];
            while (remaining > 0 && running && !socket.isClosed()) {
                int count = Math.min(remaining, pcm.length);
                input.readFully(pcm, 0, count);
                int offset = 0;
                while (offset < count) {
                    int written = track.write(pcm, offset, count - offset, AudioTrack.WRITE_BLOCKING);
                    if (written <= 0) throw new IOException("AudioTrack.write returned " + written);
                    offset += written;
                }
                remaining -= count;
            }
            long deadline = SystemClock.elapsedRealtime() + 3000;
            while (running && !socket.isClosed() && track.getPlaybackHeadPosition() < length / 2
                    && SystemClock.elapsedRealtime() < deadline) {
                SystemClock.sleep(20);
            }
            AudioDeviceInfo route = track.getRoutedDevice();
            Log.i(TAG, "Reply played " + track.getPlaybackHeadPosition() + "/" + length / 2
                    + " frames; speaker=" + (route != null
                    && route.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER));
            track.stop();
        } finally {
            track.release();
        }
    }

    private void closeServer() {
        ServerSocket s = server;
        if (s != null) try { s.close(); } catch (Exception ignore) {}
        server = null;
    }

    @Override public void onDestroy() {
        running = false;
        Socket client = currentClient;
        if (client != null) try { client.close(); } catch (Exception ignore) {}
        closeServer();
        if (worker != null) worker.interrupt();
        super.onDestroy();
    }
}
