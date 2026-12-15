import { LogBox } from "react-native"

// NativeWind's css-interop reads RN 0.88's deprecated ImageBackground as it loads, before any app module runs, so the
// warning can only be muted here, ahead of the router entry. Nothing in the app uses ImageBackground.
LogBox.ignoreLogs(["ImageBackground is deprecated"])

require("expo-router/entry")
