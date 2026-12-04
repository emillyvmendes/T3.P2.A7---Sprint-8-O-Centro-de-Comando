function criarHealthCheck(connection) {
  return async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      if (connection.readyState !== 1 || !connection.db) throw new Error('offline');
      await connection.db.command({ ping: 1 }, { timeoutMS: 2500 });
      return res.status(200).json({ status: 'ok', bancoDeDados: 'conectado', timestamp: new Date().toISOString() });
    } catch {
      return res.status(503).json({ status: 'erro', bancoDeDados: 'desconectado', timestamp: new Date().toISOString() });
    }
  };
}
module.exports = { criarHealthCheck };
