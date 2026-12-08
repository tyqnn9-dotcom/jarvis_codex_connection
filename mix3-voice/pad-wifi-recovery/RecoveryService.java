package com.apethor.padwifirecovery;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.net.wifi.SupplicantState;
import android.net.wifi.WifiInfo;
import android.net.wifi.WifiManager;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.util.Log;

public final class RecoveryService extends Service {
    private static final String TAG = "JarvisPadWifiRecovery";
    private static final String ADB_WIFI = "adb_wifi_enabled";
    private static final String CHANNEL = "home_wifi_debug_recovery";
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable restore = this::restoreWirelessDebugging;
    private ConnectivityManager connectivity;
    private WifiManager wifi;
    private Network trustedNetwork;
    private String trustedAccessPoint;
    private boolean initialized;
    private boolean armed;

    private final ConnectivityManager.NetworkCallback callback =
            new ConnectivityManager.NetworkCallback(ConnectivityManager.NetworkCallback.FLAG_INCLUDE_LOCATION_INFO) {
        @Override
        public void onCapabilitiesChanged(Network network, NetworkCapabilities capabilities) {
            Object transport = capabilities.getTransportInfo();
            if (transport instanceof WifiInfo && trusted((WifiInfo) transport)) {
                String accessPoint = ((WifiInfo) transport).getBSSID();
                if (network.equals(trustedNetwork) && accessPoint.equalsIgnoreCase(trustedAccessPoint)) {
                    return;
                }
                if (trustedNetwork != null) {
                    armed = true;
                }
                trustedNetwork = network;
                trustedAccessPoint = accessPoint;
                Log.i(TAG, "Verified configured home Wi-Fi");
                if (armed) {
                    handler.removeCallbacks(restore);
                    handler.postDelayed(restore, 3500);
                }
            } else if (network.equals(trustedNetwork)) {
                leaveHome();
            }
        }

        @Override
        public void onLost(Network network) {
            if (network.equals(trustedNetwork)) {
                leaveHome();
            }
        }
    };

    @Override
    public int onStartCommand(Intent intent, int flags, int id) {
        if (initialized) {
            return START_STICKY;
        }
        NotificationManager notifications = getSystemService(NotificationManager.class);
        notifications.createNotificationChannel(new NotificationChannel(
                CHANNEL, "平板无线调试恢复", NotificationManager.IMPORTANCE_LOW));
        startForeground(1, new Notification.Builder(this, CHANNEL)
                .setSmallIcon(android.R.drawable.stat_sys_upload_done)
                .setContentTitle("贾维斯无线调试恢复")
                .setContentText("仅在重连指定家庭 Wi-Fi 后恢复")
                .setOngoing(true).build());
        if (checkSelfPermission("android.permission.WRITE_SECURE_SETTINGS")
                != PackageManager.PERMISSION_GRANTED) {
            Log.w(TAG, "System settings permission unavailable");
            stopSelf();
            return START_NOT_STICKY;
        }
        wifi = getApplicationContext().getSystemService(WifiManager.class);
        connectivity = getSystemService(ConnectivityManager.class);
        armed = !trusted(wifi.getConnectionInfo()) || (intent != null && intent.getBooleanExtra("afterBoot", false));
        connectivity.registerNetworkCallback(
                new NetworkRequest.Builder().addTransportType(NetworkCapabilities.TRANSPORT_WIFI).build(),
                callback, handler);
        initialized = true;
        return START_STICKY;
    }

    private boolean trusted(WifiInfo info) {
        return info != null && info.getSupplicantState() == SupplicantState.COMPLETED
                && TrustedHome.SSID.equals(info.getSSID())
                && TrustedHome.allows(info.getBSSID())
                && info.getCurrentSecurityType() == WifiInfo.SECURITY_TYPE_PSK;
    }

    private void leaveHome() {
        trustedNetwork = null;
        trustedAccessPoint = null;
        armed = true;
        handler.removeCallbacks(restore);
        Log.i(TAG, "Home connection lost, next trusted connection armed");
    }

    private void restoreWirelessDebugging() {
        if (trustedNetwork == null || !trusted(wifi.getConnectionInfo())) {
            return;
        }
        armed = false;
        if (Settings.Global.getInt(getContentResolver(), ADB_WIFI, 0) == 1) {
            return;
        }
        try {
            boolean accepted = Settings.Global.putInt(getContentResolver(), ADB_WIFI, 1);
            Log.i(TAG, accepted ? "Requested wireless debugging restoration" : "System declined wireless debugging restoration");
        } catch (SecurityException error) {
            Log.w(TAG, "System denied wireless debugging restoration");
        }
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(restore);
        if (initialized) {
            connectivity.unregisterNetworkCallback(callback);
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
