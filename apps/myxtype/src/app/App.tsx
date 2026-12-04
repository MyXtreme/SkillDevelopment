import { MyxShell } from "@myx/shell";
import { useAppContext } from "./appContext.tsx";
import Main from "./layout/Main.tsx";

function App() {
  const { app } = useAppContext();
  return (
    <MyxShell appName="type" immersive={app.layoutMode === "focused"}>
      <Main />
    </MyxShell>
  );
}

export default App;
