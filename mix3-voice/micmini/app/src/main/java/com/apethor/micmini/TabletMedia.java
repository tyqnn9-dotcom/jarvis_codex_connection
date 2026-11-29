package com.apethor.micmini;

import android.app.Activity;
import android.app.Dialog;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.net.URLConnection;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONObject;

final class TabletMedia {
    private static final int SURFACE = 0xff17273a;
    private static final int STROKE = 0xff30465d;
    private static final int WHITE = 0xffeef5fc;
    private static final int MUTED = 0xffa7bbd0;
    private static final int ACCENT = 0xff91ead5;
    private static final int MAX_IMAGE_BYTES = 4 * 1024 * 1024;
    private final Activity activity;
    private final LinearLayout cards;
    private final ExecutorService images = Executors.newFixedThreadPool(2);
    private int revision;

    TabletMedia(Activity activity, LinearLayout cards) {
        this.activity = activity;
        this.cards = cards;
    }

    void close() {
        revision++;
        images.shutdownNow();
    }

    void show(JSONArray items) {
        revision++;
        cards.removeAllViews();
        if (items == null) return;
        for (int i = 0; i < items.length(); i++) {
            JSONObject item = items.optJSONObject(i);
            if (item == null) continue;
            String title = item.optString("title");
            Uri address = Uri.parse(item.optString("url"));
            if ("image".equals(item.optString("kind"))) {
                addImage(title, address, item.optString("data"));
            } else if (webAddress(address)) {
                addLink(title, address);
            }
        }
    }

    private void addLink(String title, Uri address) {
        LinearLayout card = card();
        card.setFocusable(true);
        card.setContentDescription("打开网页 " + title);
        TextView label = text(title, 17, WHITE, true);
        card.addView(label);
        card.addView(text(address.getHost() + "  ·  打开网页 ↗", 13, ACCENT, false));
        card.setOnClickListener(v -> openPage(title, address));
    }

    private void addImage(String title, Uri address, String data) {
        LinearLayout card = card();
        ImageView image = new ImageView(activity);
        image.setAdjustViewBounds(true);
        image.setScaleType(ImageView.ScaleType.FIT_CENTER);
        image.setMaxHeight(dp(390));
        image.setContentDescription(title);
        image.setVisibility(View.GONE);
        card.addView(image, new LinearLayout.LayoutParams(-1, -2));
        TextView caption = text(title, 14, WHITE, true);
        card.addView(caption);
        TextView status = text("正在载入图片…", 13, MUTED, false);
        card.addView(status);
        if (webAddress(address)) card.setOnClickListener(v -> openPage(title, address));
        int generation = revision;
        images.execute(() -> {
            if (Thread.currentThread().isInterrupted()) return;
            Bitmap bitmap;
            try {
                byte[] bytes = data.isEmpty() ? fetchImage(address) : Base64.decode(data, Base64.DEFAULT);
                bitmap = decodeImage(bytes);
            } catch (IOException | IllegalArgumentException error) {
                bitmap = null;
            }
            Bitmap result = bitmap;
            activity.runOnUiThread(() -> {
                if (generation != revision) return;
                if (result == null) {
                    status.setText(webAddress(address) ? "图片暂不可用 · 点按查看原图" : "图片暂不可用");
                    return;
                }
                image.setImageBitmap(result);
                image.setVisibility(View.VISIBLE);
                status.setVisibility(View.GONE);
                if (!webAddress(address)) image.setOnClickListener(v -> openImage(title, result));
            });
        });
    }

    private void openImage(String title, Bitmap bitmap) {
        Dialog dialog = new Dialog(activity);
        LinearLayout sheet = sheet(dialog, title, null);
        ImageView image = new ImageView(activity);
        image.setImageBitmap(bitmap);
        image.setScaleType(ImageView.ScaleType.FIT_CENTER);
        sheet.addView(image, new LinearLayout.LayoutParams(-1, 0, 1));
        display(dialog, sheet);
    }

    private static byte[] fetchImage(Uri address) throws IOException {
        if (!"https".equalsIgnoreCase(address.getScheme()) || !webAddress(address)) throw new IOException();
        URLConnection connection = new URL(address.toString()).openConnection();
        connection.setConnectTimeout(5500);
        connection.setReadTimeout(5500);
        if (connection.getContentLength() > MAX_IMAGE_BYTES) throw new IOException();
        try (InputStream input = connection.getInputStream(); ByteArrayOutputStream data = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int count;
            while ((count = input.read(buffer)) != -1) {
                if (data.size() + count > MAX_IMAGE_BYTES) throw new IOException();
                data.write(buffer, 0, count);
            }
            return data.toByteArray();
        }
    }

    private static Bitmap decodeImage(byte[] data) {
        BitmapFactory.Options options = new BitmapFactory.Options();
        options.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(data, 0, data.length, options);
        if (options.outWidth < 1 || options.outHeight < 1) return null;
        options.inSampleSize = 1;
        while (Math.max(options.outWidth, options.outHeight) / options.inSampleSize > 1800) {
            options.inSampleSize *= 2;
        }
        options.inJustDecodeBounds = false;
        return BitmapFactory.decodeByteArray(data, 0, data.length, options);
    }

    private void openPage(String title, Uri address) {
        Dialog dialog = new Dialog(activity);
        LinearLayout sheet = sheet(dialog, title, address);
        WebView web = new WebView(activity);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        android.webkit.CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !webAddress(request.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return !webAddress(Uri.parse(url));
            }
        });
        sheet.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        dialog.setOnDismissListener(v -> {
            sheet.removeView(web);
            web.destroy();
        });
        display(dialog, sheet);
        web.loadUrl(address.toString());
    }

    private LinearLayout sheet(Dialog dialog, String title, Uri address) {
        LinearLayout sheet = new LinearLayout(activity);
        sheet.setOrientation(LinearLayout.VERTICAL);
        sheet.setBackgroundColor(SURFACE);
        LinearLayout toolbar = new LinearLayout(activity);
        toolbar.setPadding(dp(15), dp(5), dp(6), dp(5));
        toolbar.setGravity(Gravity.CENTER_VERTICAL);
        TextView heading = text(title, 16, WHITE, true);
        heading.setMaxLines(2);
        toolbar.addView(heading, new LinearLayout.LayoutParams(0, -2, 1));
        Button close = new Button(activity);
        close.setText("返回面板");
        close.setOnClickListener(v -> dialog.dismiss());
        toolbar.addView(close);
        if (address != null) {
            Button browser = new Button(activity);
            browser.setText("浏览器打开");
            browser.setOnClickListener(v -> {
                try {
                    activity.startActivity(new Intent(Intent.ACTION_VIEW, address));
                } catch (android.content.ActivityNotFoundException error) {
                    android.widget.Toast.makeText(activity, "平板上没有可用的浏览器", android.widget.Toast.LENGTH_SHORT).show();
                }
            });
            toolbar.addView(browser);
        }
        sheet.addView(toolbar);
        return sheet;
    }

    private void display(Dialog dialog, LinearLayout sheet) {
        dialog.setContentView(sheet);
        dialog.show();
        if (dialog.getWindow() != null) {
            dialog.getWindow().setLayout(-1, -1);
            dialog.getWindow().setBackgroundDrawableResource(android.R.color.transparent);
        }
    }

    private LinearLayout card() {
        LinearLayout card = new LinearLayout(activity);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(14), dp(12), dp(14), dp(12));
        GradientDrawable background = new GradientDrawable();
        background.setColor(SURFACE);
        background.setCornerRadius(dp(12));
        background.setStroke(dp(1), STROKE);
        card.setBackground(background);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
        params.topMargin = dp(10);
        cards.addView(card, params);
        return card;
    }

    private TextView text(String value, int size, int color, boolean bold) {
        TextView view = new TextView(activity);
        view.setText(value);
        view.setTextSize(size);
        view.setTextColor(color);
        if (bold) view.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        return view;
    }

    private static boolean webAddress(Uri address) {
        String scheme = address.getScheme();
        return address.getHost() != null && ("https".equalsIgnoreCase(scheme) || "http".equalsIgnoreCase(scheme));
    }

    private int dp(int value) {
        return Math.round(value * activity.getResources().getDisplayMetrics().density);
    }
}
