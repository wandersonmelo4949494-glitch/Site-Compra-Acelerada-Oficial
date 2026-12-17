import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import Vitrine from "./pages/Vitrine";
import { isVitrineLocation } from "./config/vitrine";
import "./index.css";

// Decide a vitrine antes de montar o roteador e qualquer rota dinâmica de vendedor.
const exibirVitrine = isVitrineLocation(window.location.hostname, window.location.pathname);

createRoot(document.getElementById("root")!).render(exibirVitrine ? <Vitrine /> : <App />);
