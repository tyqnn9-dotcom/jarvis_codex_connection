package com.apethor.padwifirecovery;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public final class StartReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action)
                && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
                && !"com.apethor.padwifirecovery.START".equals(action)) {
            return;
        }
        context.startForegroundService(new Intent(context, RecoveryService.class)
                .putExtra("afterBoot", Intent.ACTION_BOOT_COMPLETED.equals(action)));
    }
}
