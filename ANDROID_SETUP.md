# Android
First deploy the site over HTTPS. The app opens that site.
Build without installing tools: push this folder to a private GitHub repository, add the repository variable `APP_URL`, run the "Android APK" workflow, download the APK and install it.
Or with Android Studio: `cd frontend && npm ci && npm run build && APP_URL=https://your.domain node set-url.mjs && npx cap sync android && npx cap open android`.
In the app open Assistant, choose "Turn on notifications" and allow them.
Limits: phone reminders refresh when the app is opened, so changes made on a laptop reach the phone only then. Long repeats need opening the app now and then. Force stop or battery saving can delay or block alerts. No Firebase push.

## Local AI (development)
With a recent Ollama that supports tool calling, set `AI_BASE_URL=http://localhost:11434` and `AI_MODEL` to your model. No web search.
