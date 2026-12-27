import "@fontsource/kalam/latin-700.css"
import { createRoot } from "react-dom/client"
import "./fonts.css"
import "./styles.css"
import { Shell } from "./parts/Shell"
import { Guests } from "./pages/Guests"
import { Files } from "./pages/Files"
import { Intro } from "./pages/Intro"
import { Hostel } from "./pages/Hostel"
import { People } from "./pages/People"
import { Programme } from "./pages/Programme"
import { MapPage } from "./pages/Map"
import { Volunteers } from "./pages/Volunteers"
import { Welcome } from "./pages/Welcome"

createRoot(document.getElementById("root")!).render(
  <Shell render={(p, ready) => p === "guests" ? <Guests /> : p === "programme" ? <Programme /> : p === "people" ? <People /> : p === "files" ? <Files /> : p === "intro" ? <Intro /> : p === "volunteers" ? <Volunteers /> : p === "hostel" ? <Hostel /> : p === "map" ? <MapPage /> : <Welcome ready={ready} />} />,
)
