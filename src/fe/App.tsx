import { Button } from "@/components/ui/button";
import { getGlobalVariable } from "@/fe/variables.mjs";

export default function App() {
  const applicationUrl = getGlobalVariable("VAJ_APPLICATION_URL");

  return (
    <div>
      <h1 className="text-3xl font-bold underline">
        Hello world!
      </h1>
      <p>Welcome to Vintage Archive Jungle. Let's get going baby!</p>
      <p>{applicationUrl}</p>
      <Button variant="destructive">Click me!</Button>
    </div>
  );
}
