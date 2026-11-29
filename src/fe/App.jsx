import "@/fe/global.css";
import "@/fe/normalize.css";
import { getGlobalVariable } from "@/fe/variables.mjs";

export default function App() {
  const applicationUrl = getGlobalVariable("VAJ_APPLICATION_URL");

  return (
    <div>
      <p>Welcome to Vintage Archive Jungle. Let's get going baby!</p>
      <p>{applicationUrl}</p>
    </div>
  );
}
