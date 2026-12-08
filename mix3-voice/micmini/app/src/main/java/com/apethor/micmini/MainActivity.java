package com.apethor.micmini;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputFilter;
import android.text.SpannableString;
import android.text.style.StyleSpan;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import org.json.JSONObject;
import java.text.DateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class MainActivity extends Activity {
    private static final int BG = 0xff101718;
    private static final int PANEL = 0xff192425;
    private static final int BORDER = 0xff334344;
    private static final int WHITE = 0xffedf5ee;
    private static final int MUTED = 0xffb0c0b9;
    private static final int MINT = 0xffa5e8bb;
    private static final int WARN = 0xffffc58f;
    private static final int TABLET_BG = 0xff0c1420;
    private static final int TABLET_CARD = 0xff142234;
    private static final int TABLET_EDGE = 0xff293c53;
    private static final int TABLET_MINT = 0xff86e8d0;
    private static final Pattern BOLD = Pattern.compile("\\*\\*([^*\\n]+)\\*\\*");
    private final Handler handler = new Handler(Looper.getMainLooper());
    private TextView connection;
    private TextView status;
    private TextView elapsed;
    private TextView transcript;
    private TextView progress;
    private TextView reply;
    private TextView quotaNote;
    private TextView credits;
    private QuotaWindow primary;
    private QuotaWindow secondary;
    private int lastRevision = -1;
    private boolean screenKeptOn;
    private boolean tablet;
    private String lastPhase;
    private String lastQuota;
    private String lastRich = "";
    private String supplementDraft = "";
    private String lastSupplementStatus = "";
    private TabletMedia media;
    private Button insert;
    private TextView insertStatus;
    private final Runnable refresh = new Runnable() {
        @Override public void run() {
            render(PanelFeed.snapshot());
            handler.postDelayed(this, 300);
        }
    };

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        PanelFeed.initialize(this);
        Configuration size = getResources().getConfiguration();
        tablet = size.smallestScreenWidthDp >= 600;
        if (getActionBar() != null) getActionBar().hide();
        getWindow().setStatusBarColor(surface());
        getWindow().setNavigationBarColor(surface());
        setContentView(tablet ? tabletLayout(size.screenWidthDp) : phoneLayout());

        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            startMic();
        } else {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1);
        }
    }

    private LinearLayout page(int side, int top, int bottom) {
        LinearLayout page = column();
        page.setBackgroundColor(surface());
        page.setPadding(dp(side), dp(top), dp(side), dp(bottom));
        return page;
    }

    private LinearLayout header() {
        LinearLayout header = new LinearLayout(this);
        header.setGravity(Gravity.CENTER_VERTICAL);
        TextView title = text("贾维斯", tablet ? 33 : 27, WHITE, true);
        header.addView(title, new LinearLayout.LayoutParams(0, -2, 1));
        connection = text("", tablet ? 14 : 12, accent(), true);
        connection.setPadding(dp(tablet ? 14 : 10), dp(6), dp(tablet ? 14 : 10), dp(6));
        connection.setBackground(shape(tablet ? 0xff163a38 : 0xff243a31, 16, 0));
        header.addView(connection);
        return header;
    }

    private LinearLayout phoneLayout() {
        LinearLayout page = page(20, 7, 8);
        page.addView(header());
        LinearLayout columns = new LinearLayout(this);
        columns.setBaselineAligned(false);
        page.addView(columns, new LinearLayout.LayoutParams(-1, 0, 1));
        LinearLayout left = scrollingColumn(columns, 0.46f, 0);
        LinearLayout right = scrollingColumn(columns, 0.54f, 12);
        addSession(left, 7);
        addQuota(right, 7);
        reply = content(card(right, "贾维斯回复", 7));
        LinearLayout.LayoutParams action = new LinearLayout.LayoutParams(-2, dp(40));
        action.topMargin = dp(7);
        action.gravity = Gravity.END;
        right.addView(stopButton(), action);
        return page;
    }

    private LinearLayout tabletLayout(int width) {
        boolean wide = width >= 900;
        LinearLayout page = page(wide ? 32 : 20, 16, 20);
        LinearLayout toolbar = header();
        insert = new Button(this);
        insert.setText("补充指令");
        insert.setTextSize(14);
        insert.setTextColor(TABLET_BG);
        insert.setBackground(shape(TABLET_MINT, 12, 0));
        insert.setPadding(dp(15), 0, dp(15), 0);
        insert.setEnabled(false);
        insert.setAlpha(0.45f);
        insert.setOnClickListener(v -> composeSupplement());
        LinearLayout.LayoutParams insertButton = new LinearLayout.LayoutParams(-2, dp(44));
        insertButton.leftMargin = dp(12);
        toolbar.addView(insert, insertButton);
        LinearLayout.LayoutParams stop = new LinearLayout.LayoutParams(-2, dp(48));
        stop.leftMargin = dp(10);
        toolbar.addView(stopButton(), stop);
        LinearLayout.LayoutParams toolbarRow = new LinearLayout.LayoutParams(-1, -2);
        toolbarRow.bottomMargin = dp(18);
        page.addView(toolbar, toolbarRow);

        if (!wide) {
            addQuota(page, 0);
            ScrollView scroll = new ScrollView(this);
            LinearLayout stack = column();
            LinearLayout.LayoutParams contentArea = new LinearLayout.LayoutParams(-1, 0, 1);
            contentArea.topMargin = dp(12);
            page.addView(scroll, contentArea);
            scroll.addView(stack);
            addSession(stack, 12);
            addTabletReply(card(stack, "Codex 进度与回复", 12), 18);
            return page;
        }

        LinearLayout panes = new LinearLayout(this);
        panes.setBaselineAligned(false);
        page.addView(panes, new LinearLayout.LayoutParams(-1, 0, 1));
        LinearLayout sidebar = scrollingColumn(panes, 0.31f, 0);
        addSession(sidebar, 12);

        LinearLayout main = column();
        LinearLayout.LayoutParams mainColumn = new LinearLayout.LayoutParams(0, -1, 0.69f);
        mainColumn.leftMargin = dp(20);
        panes.addView(main, mainColumn);
        addQuota(main, 0);
        LinearLayout response = card(main, "Codex 进度与回复", 12);
        LinearLayout.LayoutParams responseArea = (LinearLayout.LayoutParams) response.getLayoutParams();
        responseArea.height = 0;
        responseArea.weight = 1;
        response.setLayoutParams(responseArea);
        response.setPadding(dp(25), dp(20), dp(25), dp(18));
        ScrollView scroll = new ScrollView(this);
        response.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
        LinearLayout article = column();
        scroll.addView(article);
        addTabletReply(article, 19);
        return page;
    }

    private void addTabletReply(LinearLayout article, int size) {
        reply = content(article, size);
        LinearLayout attachments = column();
        article.addView(attachments);
        media = new TabletMedia(this, attachments);
    }

    private void addSession(LinearLayout parent, int gap) {
        LinearLayout current = card(parent, "语音会话", tablet ? 0 : gap);
        status = text("", tablet ? 27 : 23, WHITE, true);
        current.addView(status);
        elapsed = text("", tablet ? 14 : 12, MUTED, false);
        current.addView(elapsed);
        if (tablet) {
            insertStatus = text("", 13, accent(), false);
            insertStatus.setVisibility(View.GONE);
            current.addView(insertStatus);
        }
        transcript = content(card(parent, "指令转写", gap));
        if (!tablet) progress = content(card(parent, "处理进度", gap));
    }

    private void composeSupplement() {
        String turn = PanelFeed.snapshot().activeTurn;
        LinearLayout field = column();
        field.setPadding(dp(24), dp(10), dp(24), 0);
        EditText input = new EditText(this);
        input.setHint("输入要补充给当前任务的话");
        input.setText(supplementDraft);
        input.setSelection(input.length());
        input.setMinLines(2);
        input.setMaxLines(5);
        input.setFilters(new InputFilter[]{new InputFilter.LengthFilter(500)});
        Button voice = new Button(this);
        voice.setText("重新录音");
        field.addView(voice);
        TextView voiceStatus = text("", 13, MUTED, false);
        field.addView(voiceStatus);
        field.addView(input);
        AlertDialog dialog = new AlertDialog.Builder(this)
                .setTitle("补充给当前任务")
                .setView(field)
                .setNegativeButton("取消", null)
                .setPositiveButton("发送", null)
                .create();
        if (dialog.getWindow() != null) {
            dialog.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_HIDDEN);
        }
        dialog.show();
        Button send = dialog.getButton(AlertDialog.BUTTON_POSITIVE);
        String[] recording = {""};
        long[] expires = {0};
        Runnable checkDraft = new Runnable() {
            @Override public void run() {
                if (recording[0].isEmpty()) return;
                String draft = PanelFeed.takeVoiceDraft(recording[0]);
                if (draft == null && android.os.SystemClock.elapsedRealtime() < expires[0]) {
                    handler.postDelayed(this, 160);
                    return;
                }
                if (draft == null) PanelFeed.voiceCommand("cancel", recording[0], turn);
                recording[0] = "";
                voice.setText("重新录音");
                voice.setEnabled(true);
                send.setEnabled(true);
                if (draft == null || draft.isEmpty()) {
                    voiceStatus.setText(draft == null ? "转写超时，请重试。" : "没有识别到语音，请重试。");
                    return;
                }
                String original = input.getText().toString();
                input.setText(original.isEmpty() ? draft : original + "\n" + draft);
                input.setSelection(input.length());
                voiceStatus.setText("请核对转写内容，再点发送。");
            }
        };
        Runnable beginRecording = () -> {
            String id = UUID.randomUUID().toString();
            if (!PanelFeed.voiceCommand("start", id, turn)) {
                voiceStatus.setText("当前任务无法接收补充。");
                return;
            }
            recording[0] = id;
            expires[0] = android.os.SystemClock.elapsedRealtime() + 20000;
            voice.setText("结束录音");
            voiceStatus.setText("正在录音，最多 15 秒。");
            send.setEnabled(false);
            handler.post(checkDraft);
        };
        voice.setOnClickListener(v -> {
            if (recording[0].isEmpty()) {
                beginRecording.run();
            } else if (PanelFeed.voiceCommand("finish", recording[0], turn)) {
                voice.setEnabled(false);
                expires[0] = android.os.SystemClock.elapsedRealtime() + 5000;
                voiceStatus.setText("正在转写…");
            }
        });
        dialog.setOnDismissListener(v -> {
            handler.removeCallbacks(checkDraft);
            if (!recording[0].isEmpty()) PanelFeed.voiceCommand("cancel", recording[0], turn);
        });
        send.setOnClickListener(v -> {
            String value = input.getText().toString().trim();
            if (value.isEmpty()) {
                input.setError("请先写下补充内容");
            } else if (PanelFeed.supplement(value, turn)) {
                supplementDraft = value;
                dialog.dismiss();
            } else {
                input.setError("当前任务无法接收补充，文本会保留在这里");
            }
        });
        beginRecording.run();
    }

    private void addQuota(LinearLayout parent, int gap) {
        LinearLayout quota = card(parent, "Codex 额度", gap);
        quotaNote = text("", 12, MUTED, false);
        quota.addView(quotaNote);
        LinearLayout windows = new LinearLayout(this);
        windows.setPadding(0, dp(10), 0, 0);
        quota.addView(windows);
        primary = new QuotaWindow(windows, 0);
        secondary = new QuotaWindow(windows, 10);
        credits = text("", 13, WHITE, false);
        credits.setPadding(0, dp(9), 0, 0);
        quota.addView(credits);
    }

    private Button stopButton() {
        Button stop = new Button(this);
        stop.setText("停止监听");
        stop.setTextSize(13);
        stop.setTextColor(MUTED);
        stop.setBackground(shape(tablet ? TABLET_CARD : PANEL, 10, tablet ? TABLET_EDGE : BORDER));
        stop.setOnClickListener(v -> {
            stopService(new Intent(this, MicService.class));
            finish();
        });
        return stop;
    }

    @Override protected void onStart() {
        super.onStart();
        handler.post(refresh);
    }

    @Override protected void onResume() {
        super.onResume();
        if (tablet && Build.VERSION.SDK_INT >= 31) {
            handler.post(this::startTabletWifiRecovery);
        }
    }

    private void startTabletWifiRecovery() {
        String recoveryPackage = "com.apethor.padwifirecovery";
        try {
            Intent recovery = new Intent().setClassName(recoveryPackage, recoveryPackage + ".RecoveryService");
            android.content.ComponentName started = startForegroundService(recovery);
            android.util.Log.i("JarvisWifiRecovery", started == null
                    ? "Recovery service could not be resolved"
                    : "Started recovery from tablet panel");
        } catch (SecurityException | IllegalStateException error) {
            android.util.Log.w("JarvisWifiRecovery", "Could not start tablet Wi-Fi recovery", error);
        }
    }

    @Override protected void onStop() {
        handler.removeCallbacks(refresh);
        keepScreenOn(false);
        super.onStop();
    }

    @Override protected void onDestroy() {
        if (media != null) media.close();
        super.onDestroy();
    }

    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if (request == 1 && results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) startMic();
    }

    private void startMic() {
        Intent service = new Intent(this, MicService.class);
        if (Build.VERSION.SDK_INT >= 26) startForegroundService(service); else startService(service);
    }

    private void render(PanelFeed.Snapshot state) {
        keepScreenOn(state.keepScreenOn);
        long now = System.currentTimeMillis();
        boolean awaiting = "wake".equals(state.phase) || "partial".equals(state.phase);
        boolean expired = awaiting && now - state.updatedAt > 15000;
        String phase = expired ? "ready" : state.phase;
        if (state.revision != lastRevision || !phase.equals(lastPhase)) {
            lastRevision = state.revision;
            lastPhase = phase;
            connection.setText(state.connected ? state.link : "未连接");
            connection.setTextColor(state.connected ? accent() : MUTED);
            status.setTextColor("error".equals(phase) || "reject".equals(phase) ? WARN : WHITE);
            status.setText(state.connected ? statusFor(phase) : "等待电脑连接");
            show(transcript, "partial".equals(phase) ? state.draft : state.transcript, "唤醒后显示你说的话");
            if (tablet) {
                renderTabletReply(state);
            } else {
                show(progress, state.progress, "收到指令后显示执行状态");
                show(reply, state.reply, "回复会显示在这里");
            }
            if (!state.quota.equals(lastQuota)) {
                lastQuota = state.quota;
                renderQuota(state.quota);
            }
        }
        if (!state.connected) {
            setChanged(elapsed, state.notice.isEmpty() ? "请在电脑上启动语音监听" : state.notice);
        } else if ("wake".equals(phase) || "partial".equals(phase)) {
            setChanged(elapsed, "请继续说");
        } else if (!state.notice.isEmpty()) {
            setChanged(elapsed, state.notice);
        } else if (state.startedAt == 0 || "ready".equals(phase)) {
            setChanged(elapsed, "说「贾维斯」开始");
        } else {
            boolean finished = "done".equals(phase) || "error".equals(phase) || "reject".equals(phase);
            long end = finished ? state.updatedAt : now;
            long seconds = Math.max(0, end - state.startedAt) / 1000;
            setChanged(elapsed, String.format(Locale.CHINA, "用时 %02d:%02d", seconds / 60, seconds % 60));
        }
    }

    private void renderTabletReply(PanelFeed.Snapshot state) {
        insert.setEnabled(state.canInsert);
        insert.setAlpha(state.canInsert ? 1f : 0.45f);
        insertStatus.setVisibility(state.supplementStatus.isEmpty() ? View.GONE : View.VISIBLE);
        setChanged(insertStatus, state.supplementStatus);
        if (!state.supplementStatus.equals(lastSupplementStatus)) {
            lastSupplementStatus = state.supplementStatus;
            if ("已补充到本轮。".equals(lastSupplementStatus)) supplementDraft = "";
        }
        if (state.richReply.isEmpty()) {
            boolean working = "queued".equals(state.phase) || "working".equals(state.phase);
            String body = state.reply.isEmpty() && working ? state.progress : state.reply;
            show(reply, body, working ? "等待 Codex 返回进度…" : "回复会显示在这里");
            reply.setVisibility(View.VISIBLE);
            if (!lastRich.isEmpty()) media.show(null);
        } else if (!state.richReply.equals(lastRich)) {
            try {
                JSONObject rich = new JSONObject(state.richReply);
                String body = rich.optString("body");
                reply.setVisibility(body.isEmpty() ? View.GONE : View.VISIBLE);
                reply.setTextColor(WHITE);
                reply.setText(styleReply(body));
                media.show(rich.optJSONArray("cards"));
            } catch (org.json.JSONException error) {
                show(reply, state.reply, "回复会显示在这里");
                media.show(null);
            }
        }
        lastRich = state.richReply;
    }

    private CharSequence styleReply(String body) {
        Matcher matcher = BOLD.matcher(body);
        android.text.SpannableStringBuilder result = new android.text.SpannableStringBuilder();
        int previous = 0;
        while (matcher.find()) {
            result.append(body, previous, matcher.start());
            SpannableString bold = new SpannableString(matcher.group(1));
            bold.setSpan(new StyleSpan(Typeface.BOLD), 0, bold.length(), 0);
            result.append(bold);
            previous = matcher.end();
        }
        return result.append(body, previous, body.length());
    }

    private void keepScreenOn(boolean enabled) {
        if (screenKeptOn == enabled) return;
        screenKeptOn = enabled;
        if (enabled) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    private String statusFor(String phase) {
        switch (phase) {
            case "wake": return "已唤醒";
            case "partial": return "正在转写";
            case "queued": return "正在提交";
            case "working": return "Codex 处理中";
            case "reply": return "正在回复";
            case "done": return "本轮已完成";
            case "reject": return "请重新说一次";
            case "error": return "处理遇到问题";
            default: return "等待唤醒";
        }
    }

    private void renderQuota(String payload) {
        JSONObject data;
        try {
            data = new JSONObject(payload);
        } catch (org.json.JSONException unavailable) {
            data = new JSONObject();
        }
        long fetched = data.optLong("updated");
        quotaNote.setText(fetched > 0
                ? "更新于 " + DateFormat.getTimeInstance(DateFormat.SHORT).format(new Date(fetched * 1000))
                    + (data.optBoolean("stale") ? " · 刷新失败" : "")
                : data.optString("status", "正在等待读取"));
        primary.update(data.optJSONObject("primary"), "5 小时");
        secondary.update(data.optJSONObject("secondary"), "每周");
        String balance = data.optString("balance");
        int resetCredits = data.optInt("resetCredits", -1);
        String creditText = balance.isEmpty() ? "" : "额外积分 " + balance;
        if (resetCredits >= 0) {
            creditText += (creditText.isEmpty() ? "" : "   ·   ") + "可用重置 " + resetCredits + " 次";
        }
        credits.setVisibility(creditText.isEmpty() ? View.GONE : View.VISIBLE);
        credits.setText(creditText);
    }

    private void show(TextView target, String value, String empty) {
        setChanged(target, value.isEmpty() ? empty : value.trim());
        target.setTextColor(value.isEmpty() ? MUTED : WHITE);
    }

    private void setChanged(TextView target, String value) {
        if (!value.contentEquals(target.getText())) target.setText(value);
    }

    private LinearLayout card(LinearLayout page, String label, int margin) {
        LinearLayout box = column();
        int side = tablet ? 18 : 14;
        box.setPadding(dp(side), dp(tablet ? 15 : 11), dp(side), dp(tablet ? 16 : 12));
        box.setBackground(shape(tablet ? TABLET_CARD : PANEL, tablet ? 17 : 13,
                tablet ? TABLET_EDGE : BORDER));
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
        params.topMargin = dp(margin);
        page.addView(box, params);
        TextView heading = text(label, tablet ? 15 : 13, accent(), true);
        heading.setPadding(0, 0, 0, dp(tablet ? 8 : 4));
        box.addView(heading);
        return box;
    }

    private TextView content(LinearLayout box) {
        return content(box, tablet ? 16 : 15);
    }

    private TextView content(LinearLayout box, int size) {
        TextView body = text("", size, WHITE, false);
        body.setLineSpacing(dp(tablet ? 5 : 3), 1);
        body.setTextIsSelectable(true);
        box.addView(body);
        return body;
    }

    private TextView text(String value, int size, int color, boolean bold) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(size);
        view.setTextColor(color);
        if (bold) view.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        return view;
    }

    private LinearLayout column() {
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        return layout;
    }

    private LinearLayout scrollingColumn(LinearLayout parent, float weight, int gap) {
        ScrollView view = new ScrollView(this);
        view.setFillViewport(true);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(0, -1, weight);
        params.leftMargin = dp(gap);
        parent.addView(view, params);
        LinearLayout content = column();
        view.addView(content);
        return content;
    }

    private GradientDrawable shape(int fill, int radius, int stroke) {
        GradientDrawable background = new GradientDrawable();
        background.setColor(fill);
        background.setCornerRadius(dp(radius));
        if (stroke != 0) background.setStroke(dp(1), stroke);
        return background;
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private int surface() {
        return tablet ? TABLET_BG : BG;
    }

    private int accent() {
        return tablet ? TABLET_MINT : MINT;
    }

    private class QuotaWindow {
        private final TextView name;
        private final TextView percent;
        private final ProgressBar bar;
        private final TextView reset;

        QuotaWindow(LinearLayout parent, int margin) {
            LinearLayout section = column();
            section.setPadding(dp(9), dp(7), dp(9), dp(7));
            section.setBackground(shape(surface(), 9, 0));
            LinearLayout.LayoutParams span = new LinearLayout.LayoutParams(0, -2, 1);
            span.leftMargin = dp(margin);
            parent.addView(section, span);
            name = text("", 12, MUTED, false);
            percent = text("", 20, WHITE, true);
            bar = new ProgressBar(MainActivity.this, null, android.R.attr.progressBarStyleHorizontal);
            bar.setMax(100);
            bar.setProgressTintList(android.content.res.ColorStateList.valueOf(accent()));
            reset = text("", 11, MUTED, false);
            section.addView(name);
            section.addView(percent);
            section.addView(bar, new LinearLayout.LayoutParams(-1, dp(5)));
            section.addView(reset);
        }

        void update(JSONObject value, String fallbackName) {
            name.setText(value == null ? fallbackName : value.optString("label", fallbackName));
            int remaining = value == null ? -1 : value.optInt("remaining", -1);
            percent.setText(remaining < 0 ? "未提供" : "剩余 " + remaining + "%");
            bar.setProgress(Math.max(0, remaining));
            long time = value == null ? 0 : value.optLong("resets");
            reset.setText(time > 0 ? DateFormat.getDateTimeInstance(DateFormat.SHORT,
                    DateFormat.SHORT).format(new Date(time * 1000)) + " 重置" : "暂无重置时间");
        }
    }
}
