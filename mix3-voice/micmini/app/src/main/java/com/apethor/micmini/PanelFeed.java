package com.apethor.micmini;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.SystemClock;
import java.util.ArrayDeque;
import org.json.JSONException;
import org.json.JSONObject;

final class PanelFeed {
    private static final long FOLLOW_UP_MILLIS = 15000;
    private static SharedPreferences history;
    private static boolean tablet;
    private static boolean connected;
    private static int revision;
    private static int connectionId;
    private static int pendingSpeech;
    private static long listeningUntil;
    private static String phase = "ready";
    private static String transcript = "";
    private static String progress = "";
    private static String reply = "";
    private static String draft = "";
    private static String notice = "";
    private static String link = "已连接";
    private static String quota = "";
    private static String richReply = "";
    private static String supplement = "";
    private static String supplementStatus = "";
    private static boolean insertEnabled;
    private static boolean insertPending;
    private static boolean relayReady;
    private static String activeTurn = "";
    private static final ArrayDeque<String> voiceCommands = new ArrayDeque<>();
    private static String voiceDraftId = "";
    private static String voiceDraftText;
    private static String mirrorTurn = "";
    private static long startedAt;
    private static long updatedAt;

    static synchronized void initialize(Context context) {
        if (history != null) return;
        tablet = context.getResources().getConfiguration().smallestScreenWidthDp >= 600;
        history = context.getSharedPreferences("voice_record", Context.MODE_PRIVATE);
        phase = history.getString("phase", "ready");
        transcript = history.getString("transcript", "");
        progress = history.getString("progress", "");
        reply = history.getString("reply", "");
        notice = history.getString("notice", "");
        startedAt = history.getLong("startedAt", 0);
        updatedAt = history.getLong("updatedAt", 0);
        if (taskRunning()) {
            phase = "error";
            notice = "上次连接已中断。";
        }
    }

    private static boolean taskRunning() {
        return "queued".equals(phase) || "working".equals(phase) || "reply".equals(phase);
    }

    private static void saveRecord() {
        if (history == null) return;
        history.edit().putString("phase", phase).putString("transcript", transcript)
                .putString("progress", progress).putString("reply", reply).putString("notice", notice)
                .putLong("startedAt", startedAt).putLong("updatedAt", updatedAt).apply();
    }

    static synchronized int connection(boolean available) {
        connected = available;
        if (available) connectionId++;
        pendingSpeech = 0;
        listeningUntil = 0;
        insertEnabled = false;
        insertPending = false;
        relayReady = false;
        activeTurn = "";
        voiceCommands.clear();
        voiceDraftId = "";
        voiceDraftText = null;
        supplement = "";
        revision++;
        if (!available && taskRunning()) {
            phase = "error";
            notice = "电脑连接已中断。";
            updatedAt = System.currentTimeMillis();
            saveRecord();
        }
        return connectionId;
    }

    static synchronized void speechQueued(int source) {
        if (connected && source == connectionId) pendingSpeech++;
    }

    static synchronized boolean supplement(String text, String expectedTurn) {
        if (!connected || !relayReady || !insertEnabled || insertPending || !activeTurn.equals(expectedTurn)
                || text.isEmpty() || text.length() > 500) return false;
        try {
            supplement = new JSONObject().put("id", expectedTurn).put("text", text).toString();
        } catch (JSONException invalid) {
            return false;
        }
        insertPending = true;
        supplementStatus = "正在发送补充…";
        revision++;
        return true;
    }

    static synchronized String takeSupplement(int source) {
        if (!connected || source != connectionId) return "";
        if (!voiceCommands.isEmpty()) return voiceCommands.removeFirst();
        String text = supplement;
        supplement = "";
        return text;
    }

    static synchronized boolean voiceCommand(String action, String id, String expectedTurn) {
        if (!connected || voiceCommands.size() >= 8) return false;
        if ("start".equals(action)) {
            if (!relayReady || !insertEnabled || insertPending || !activeTurn.equals(expectedTurn)) return false;
            voiceDraftId = id;
            voiceDraftText = null;
        } else if (!voiceDraftId.equals(id)) {
            return false;
        }
        try {
            voiceCommands.addLast(new JSONObject().put("voice", action).put("id", id).toString());
        } catch (JSONException invalid) {
            return false;
        }
        if ("cancel".equals(action)) {
            voiceDraftId = "";
            voiceDraftText = null;
        }
        return true;
    }

    static synchronized String takeVoiceDraft(String id) {
        if (!voiceDraftId.equals(id) || voiceDraftText == null) return null;
        String result = voiceDraftText;
        voiceDraftId = "";
        voiceDraftText = null;
        return result;
    }

    static synchronized void speechFinished(int source) {
        if (!connected || source != connectionId || pendingSpeech == 0) return;
        pendingSpeech--;
        if (pendingSpeech == 0 && "done".equals(phase)) {
            listeningUntil = SystemClock.elapsedRealtime() + FOLLOW_UP_MILLIS;
        }
    }

    static synchronized void accept(String event, String value) {
        long now = System.currentTimeMillis();
        boolean recordChanged = true;
        switch (event) {
            case "link":
                link = value;
                revision++;
                return;
            case "quota":
                quota = value;
                revision++;
                return;
            case "rich":
                richReply = value;
                revision++;
                return;
            case "mirror":
                acceptMirror(value, now);
                return;
            case "insert":
                if ("0".equals(value)) {
                    insertEnabled = false;
                } else {
                    activeTurn = value;
                    insertEnabled = true;
                }
                revision++;
                return;
            case "relayLink":
                relayReady = "1".equals(value);
                revision++;
                return;
            case "voiceDraft":
                try {
                    JSONObject draft = new JSONObject(value);
                    if (voiceDraftId.equals(draft.getString("id"))) {
                        voiceDraftText = draft.optString("text");
                    }
                } catch (JSONException ignored) {}
                return;
            case "steerReceipt":
                try {
                    JSONObject receipt = new JSONObject(value);
                    if (activeTurn.equals(receipt.getString("id"))) {
                        supplementStatus = receipt.getString("status");
                        insertPending = false;
                        revision++;
                    }
                } catch (JSONException ignored) {}
                return;
            case "steerStatus":
                supplementStatus = value;
                insertPending = false;
                revision++;
                return;
            case "wake":
                if (taskRunning()) return;
                phase = "wake";
                draft = "";
                notice = "";
                listeningUntil = SystemClock.elapsedRealtime() + FOLLOW_UP_MILLIS;
                recordChanged = false;
                break;
            case "start":
            case "partial":
                if (taskRunning()) return;
                draft = value;
                notice = "";
                phase = "partial";
                listeningUntil = SystemClock.elapsedRealtime() + FOLLOW_UP_MILLIS;
                recordChanged = false;
                break;
            case "queued":
                mirrorTurn = "";
                activeTurn = "";
                progress = "";
                reply = "";
                richReply = "";
                supplementStatus = "";
                insertEnabled = false;
                insertPending = false;
                supplement = "";
                transcript = value;
                draft = "";
                notice = "";
                startedAt = now;
                phase = event;
                listeningUntil = 0;
                break;
            case "working":
                phase = event;
                break;
            case "progress":
                if (tablet && !reply.isEmpty()) break;
                progress = append(progress, value, 4000);
                break;
            case "activity":
                if (tablet && !reply.isEmpty()) break;
                progress = append(progress, "· " + value + "\n", 4000);
                break;
            case "reply":
                reply = append(reply, value, 10000);
                if (tablet && !reply.isEmpty()) progress = "";
                phase = "reply";
                break;
            case "done":
            case "error":
                insertEnabled = false;
                supplement = "";
                if (insertPending) supplementStatus = "本轮已结束，补充未确认。";
                insertPending = false;
                phase = event;
                listeningUntil = "done".equals(event)
                        ? SystemClock.elapsedRealtime() + FOLLOW_UP_MILLIS : 0;
                if (!value.isEmpty()) progress = append(progress, value, 4000);
                break;
            case "reject":
                if (taskRunning()) return;
                phase = event;
                draft = "";
                notice = value;
                listeningUntil = 0;
                recordChanged = false;
                break;
            default:
                return;
        }
        updatedAt = now;
        revision++;
        if (recordChanged) saveRecord();
    }

    private static void acceptMirror(String value, long now) {
        if (mirrorTurn.isEmpty() && taskRunning()) return;
        try {
            JSONObject turn = new JSONObject(value);
            String id = turn.getString("id");
            String nextPhase = turn.getString("phase");
            boolean newTurn = !id.equals(mirrorTurn);
            if (newTurn) {
                supplementStatus = "";
                insertEnabled = false;
                insertPending = false;
                supplement = "";
            }
            mirrorTurn = id;
            activeTurn = id;
            insertEnabled = "working".equals(nextPhase);
            phase = nextPhase;
            transcript = turn.optString("transcript");
            reply = turn.optString("reply");
            progress = reply.isEmpty() ? turn.optString("progress") : "";
            notice = turn.optString("notice");
            startedAt = turn.optLong("started") * 1000;
            updatedAt = now;
            JSONObject rich = turn.optJSONObject("rich");
            richReply = rich == null ? "" : rich.toString();
            revision++;
            saveRecord();
        } catch (JSONException invalid) {
            android.util.Log.w(MicService.TAG, "Invalid mirrored panel state", invalid);
        }
    }

    private static String append(String current, String value, int max) {
        if (current.length() >= max) return current;
        String combined = current + value;
        if (combined.length() <= max) return combined;
        int end = Character.isHighSurrogate(combined.charAt(max - 1)) ? max - 1 : max;
        return combined.substring(0, end) + "…";
    }

    static synchronized Snapshot snapshot() {
        boolean keepScreenOn = connected && (taskRunning() || pendingSpeech > 0
                || SystemClock.elapsedRealtime() < listeningUntil);
        return new Snapshot(connected, revision, phase, transcript, progress, reply, draft, notice, link, quota,
                startedAt, updatedAt, keepScreenOn, richReply, supplementStatus,
                connected && relayReady && insertEnabled && !insertPending, activeTurn);
    }

    static final class Snapshot {
        final boolean connected;
        final int revision;
        final String phase;
        final String transcript;
        final String progress;
        final String reply;
        final String draft;
        final String notice;
        final String link;
        final String quota;
        final long startedAt;
        final long updatedAt;
        final boolean keepScreenOn;
        final String richReply;
        final String supplementStatus;
        final boolean canInsert;
        final String activeTurn;

        Snapshot(boolean connected, int revision, String phase, String transcript,
                String progress, String reply, String draft, String notice, String link, String quota,
                long startedAt, long updatedAt, boolean keepScreenOn,
                String richReply, String supplementStatus, boolean canInsert, String activeTurn) {
            this.connected = connected;
            this.revision = revision;
            this.phase = phase;
            this.transcript = transcript;
            this.progress = progress;
            this.reply = reply;
            this.draft = draft;
            this.notice = notice;
            this.link = link;
            this.quota = quota;
            this.startedAt = startedAt;
            this.updatedAt = updatedAt;
            this.keepScreenOn = keepScreenOn;
            this.richReply = richReply;
            this.supplementStatus = supplementStatus;
            this.canInsert = canInsert;
            this.activeTurn = activeTurn;
        }
    }
}
