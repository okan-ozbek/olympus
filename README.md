# olympus

Olympus is a React Native workout tracker for starting, logging, and comparing recurring workouts. The first prototype uses two starter workouts and labeled sample history so the weekly comparison is available on the first run.

See the [product roadmap](ROADMAP.md) for milestones, the implementation checklist, and decisions to revisit as the product develops.

## Run the prototype

### Windows browser preview

With Node.js 24 installed, run `npm ci` and then `npm run web`. Open [the local preview](http://localhost:8081) if the browser stays closed. You can try the same workout screens with sample history. The browser keeps changes in memory while the tab is open and resets them on reload.

### Android and iOS development builds

Install Node.js 24 and run `npm ci`. Build and open the app with `npm run android` from a machine with Android Studio and an emulator or device configured. On a Mac with Xcode, use `npm run ios`. Once the development app is installed, use `npm start` for subsequent runs. The prototype uses an Expo development build with SQLCipher enabled and stores its database key in platform secure storage. SQLCipher requires this development build. [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/) · [Expo SQLite encryption](https://docs.expo.dev/versions/latest/sdk/sqlite/#sqlcipher)

## Try the first pass

1. Start **Upper body**. Open a working set and use the previous entry or enter your own reps and load. Tap **Log set** to save.
2. Add a permanent and a temporary note, advance to the next exercise, and close the app. Reopen it and tap **Resume** to see the saved exercise and set progress.
3. Finish the workout and check the previous-week reference in the summary. In **Lower body**, compare the Romanian deadlift slot with the sample session that used dumbbells to see how substitutions affect matching.
4. Open **History** to revisit the summary and **Profile** to see totals from your own workouts.

Run `npm run check` for TypeScript and workout logic checks. The [roadmap](ROADMAP.md#phase-1--workout-logging-prototype) tracks the remaining on-device validation.
