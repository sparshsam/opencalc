import { createRoot } from "react-dom/client";
import "./styles/fonts.css";
import "./styles/tokens.css";
import "./styles/app.css";
import { App } from "./ui/App";

const container = document.getElementById("root");
if (!container) throw new Error("OpenCalc could not find its root element.");

createRoot(container).render(<App />);
