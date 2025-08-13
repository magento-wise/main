import SetupCheck from "./dev/SetupCheck";
import OrgVideosSmoke from "./dev/OrgVideosSmoke";

const ORG = "543ee13b-2aee-46c0-bfde-c3ec127f6af0";

export default function App() {
  return (
    <div style={{ maxWidth: 960, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>AuthorityRank Dev Harness</h1>
      <SetupCheck />
      <h2 style={{ marginTop: 24 }}>Org Videos (Smoke)</h2>
      <OrgVideosSmoke orgId={ORG} />
    </div>
  );
}
