package app.naja;

import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;

import androidx.browser.customtabs.CustomTabsIntent;
import androidx.browser.trusted.TrustedWebActivityIntent;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;

/** Opens the site as a Trusted Web Activity, with a Custom Tab as the fallback. */
public class MainActivity extends Activity {
  private static final String URL = "https://naja-ten.vercel.app/";

  @Override
  protected void onCreate(Bundle state) {
    super.onCreate(state);
    Uri uri = Uri.parse(URL);
    try {
      TrustedWebActivityIntent twa = new TrustedWebActivityIntentBuilder(uri).build(null);
      twa.launchTrustedWebActivity(this);
    } catch (Throwable error) {
      try {
        CustomTabsIntent tab = new CustomTabsIntent.Builder().setShowTitle(false).build();
        tab.launchUrl(this, uri);
      } catch (Throwable ignored) {
        startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW, uri));
      }
    }
    finish();
  }
}
