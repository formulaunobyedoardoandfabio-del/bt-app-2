package __PKG__;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;

// 2/1/2027 (Edoardo: "collegare F1 TV o Sky e scegliere cosa guardare della diretta"): i video di F1 TV e Sky sono protetti
// e le loro condizioni vietano di metterli in un'altra app, quindi Sector 4 non li mostra: apre la LORO app (o il sito)
// nell'altra metà dello schermo, accanto a Sector 4 (FLAG_ACTIVITY_LAUNCH_ADJACENT: da Android 12L anche da tutto schermo).
// apps({ packages }) dice quali di quelle app ci sono sul telefono (i package sono dichiarati in <queries> nel manifest da
// scripts/prepare_android.py); open({ pkg, url, adjacent }) apre l'app se c'è, altrimenti l'indirizzo.
@CapacitorPlugin(name = "BtWatch")
public class BtWatchPlugin extends Plugin {

    private boolean has(String pkg) {
        try {
            getContext().getPackageManager().getPackageInfo(pkg, 0);
            return true;
        } catch (Throwable e) {
            return false;
        }
    }

    @PluginMethod
    public void apps(PluginCall call) {
        JSArray out = new JSArray();
        try {
            JSONArray list = call.getArray("packages", new JSArray());
            for (int i = 0; i < list.length(); i++) {
                String p = list.optString(i, "");
                if (p.length() > 0 && has(p)) out.put(p);
            }
        } catch (Throwable ignored) {
        }
        JSObject r = new JSObject();
        r.put("installed", out);
        call.resolve(r);
    }

    @PluginMethod
    public void open(PluginCall call) {
        String pkg = call.getString("pkg", "");
        String url = call.getString("url", "");
        Boolean adj = call.getBoolean("adjacent", true);
        boolean adjacent = adj == null || adj;
        Intent intent = null;
        String how = "web";
        if (pkg != null && pkg.length() > 0 && has(pkg)) {
            intent = getContext().getPackageManager().getLaunchIntentForPackage(pkg);
            if (intent != null) how = "app";
        }
        if (intent == null) {
            if (url == null || url.length() == 0) {
                call.reject("Nessun indirizzo da aprire");
                return;
            }
            intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        boolean split = false;
        if (adjacent && Build.VERSION.SDK_INT >= 24) {
            intent.addFlags(Intent.FLAG_ACTIVITY_LAUNCH_ADJACENT);
            split = Build.VERSION.SDK_INT >= 32 || (getActivity() != null && getActivity().isInMultiWindowMode());
        }
        try {
            if (getActivity() != null) getActivity().startActivity(intent);
            else getContext().startActivity(intent);
        } catch (Throwable e) {
            call.reject("L'app non si apre");
            return;
        }
        JSObject r = new JSObject();
        r.put("how", how);
        r.put("split", split);
        call.resolve(r);
    }
}
