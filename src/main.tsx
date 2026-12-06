import { createRoot } from "react-dom/client";
import TownPage from "./TownPage";

createRoot(document.getElementById("root")!).render(<TownPage search={location.search}/>);
