// src/App.tsx
import SetupCheck from "./dev/SetupCheck";
import OrgVideosSmoke from "./dev/OrgVideosSmoke";

// Use the org that already has records:
const ORG_ID = "543ee13b-2aee-46c0-bfde-c3ec127f6af0";

export default function App() {
  return (
    <div>
      <SetupCheck />
      <OrgVideosSmoke orgId={ORG_ID} />
    </div>
  );
}
