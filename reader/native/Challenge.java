package app.jm.ui;

import android.app.*;
import android.content.*;
import android.os.Bundle;
import android.view.*;
import android.widget.*;

public final class Challenge extends Activity {
    private static final int VERIFY = 608;
    private TextView hint;
    private String action;
    private boolean verifying;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        action = getIntent().getStringExtra("action");
        boolean unlock = "unlock".equals(action);
        String label = unlock ? "解锁 JMComic" : "disable".equals(action) ? "关闭应用锁" : "开启应用锁";
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setGravity(Gravity.CENTER);
        layout.setBackgroundColor(0xff101c33);
        TextView title = new TextView(this);
        title.setText("JMComic"); title.setTextColor(0xfff5faff); title.setTextSize(28);
        hint = new TextView(this);
        hint.setText(unlock ? "应用已锁定" : "请使用系统锁屏验证确认更改");
        hint.setTextColor(0xffd3def0); hint.setGravity(Gravity.CENTER);
        hint.setPadding(48,32,48,60);
        Button button = new Button(this);
        button.setText(label); button.setAllCaps(false);
        button.setOnClickListener(v -> verify(label));
        layout.addView(title); layout.addView(hint); layout.addView(button);
        setContentView(layout);
        if (!unlock && state == null) verify(label);
    }
    @SuppressWarnings("deprecation")
    private void verify(String label) {
        if (verifying) return;
        try {
            KeyguardManager km = getSystemService(KeyguardManager.class);
            Intent prompt = km.isDeviceSecure() ? km.createConfirmDeviceCredentialIntent(label,"请完成系统验证") : null;
            if (prompt != null) {
                verifying = true;
                startActivityForResult(prompt,VERIFY);
                return;
            }
        } catch (RuntimeException e) { verifying = false; }
        hint.setText("请先在系统设置中设置锁屏密码，再回来重试");
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request,result,data);
        if (request != VERIFY || !verifying) return;
        verifying = false;
        if (result == RESULT_OK) {
            if (((Privacy)getApplication()).authorize(action)) finish();
            else hint.setText("无法保存状态，请重新打开应用");
        } else if ("unlock".equals(action)) {
            hint.setText("未通过验证，点下方按钮重试");
        } else finish();
    }
    @Override public void onBackPressed() {
        if ("unlock".equals(action)) moveTaskToBack(true);
        else finish();
    }
}
