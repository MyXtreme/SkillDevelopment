import { MyxShell } from "@myx/shell";
import { TypingSettings } from "../features/settings/TypingSettings";
import TypingScreen from "./TypingScreen";

function App() {
  return (
    <MyxShell appName="type" settings={<TypingSettings />}>
      <TypingScreen />
    </MyxShell>
  );
}

export default App;
