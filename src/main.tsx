import React from "react";
import ReactDOM from "react-dom/client";
import Home from "./pages/Home";
import "./index.css";

class AppErrorBoundary extends React.Component<{children:React.ReactNode},{error:string|null}> {
  state={error:null as string|null};
  static getDerivedStateFromError(error:unknown) {
    return {error:error instanceof Error ? error.message : String(error)};
  }
  componentDidCatch(error:unknown, info:unknown) {
    console.error("Backshop render failure:", error, info);
  }
  render() {
    if (this.state.error) {
      return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24,background:"#f5f6f3",fontFamily:"Arial,sans-serif"}}>
        <section style={{maxWidth:620,width:"100%",background:"#fff",padding:28,borderRadius:16,border:"1px solid #e3e6df"}}>
          <h1 style={{marginTop:0}}>Backshop could not load</h1>
          <p>The app encountered a startup error. This message helps identify the cause.</p>
          <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",background:"#f8fafc",padding:14,borderRadius:8}}>{this.state.error}</pre>
          <button onClick={()=>window.location.reload()} style={{padding:"10px 16px",background:"#343638",color:"#fff",border:0,borderRadius:8}}>Reload app</button>
        </section>
      </main>;
    }
    return this.props.children;
  }
}

window.addEventListener("error", (event) => console.error("Backshop window error:", event.error || event.message));
window.addEventListener("unhandledrejection", (event) => console.error("Backshop unhandled rejection:", event.reason));

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppErrorBoundary><Home /></AppErrorBoundary>
  </React.StrictMode>
);
