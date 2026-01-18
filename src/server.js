const app = require('./app');

const PORT = process.env.METRICS_V2_PORT || 4000;

app.listen(PORT, () => {
  console.log(`[metrics-v2] Server listening on http://localhost:${PORT}`);
  console.log(
    `[metrics-v2] Swagger UI available at http://localhost:${PORT}/api-docs`,
  );
});


