/**
 * Резервная оболочка проекта.
 *
 * Издание «Из жизни одного бездельника» собрано как набор самостоятельных
 * HTML-страниц в public/ (главы, оглавление, справочные разделы) и корневой
 * index.html. Этот компонент в сборке не участвует; он оставлен на случай,
 * если понадобится подключить React-оболочку поверх готовых страниц.
 */
export default function App() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "2rem",
        background: "#f6f0e2",
        color: "#2b2419",
        fontFamily: '"Lora", Georgia, serif',
        textAlign: "center",
      }}
    >
      <div style={{ maxWidth: "34rem" }}>
        <p style={{ letterSpacing: ".18em", textTransform: "uppercase", fontSize: ".7rem", color: "#a97b2f" }}>
          Йозеф фон Эйхендорф · 1826
        </p>
        <h1 style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: "2.6rem", lineHeight: 1.05, margin: ".4rem 0 1rem" }}>
          Из жизни одного бездельника
        </h1>
        <p style={{ lineHeight: 1.7, color: "#473d30" }}>
          Повесть в десяти главах. Открыть издание:{" "}
          <a href="index.html" style={{ color: "#2e5a43" }}>
            оглавление
          </a>{" "}
          или{" "}
          <a href="glava-01.html" style={{ color: "#2e5a43" }}>
            первую главу
          </a>
          .
        </p>
      </div>
    </main>
  );
}
