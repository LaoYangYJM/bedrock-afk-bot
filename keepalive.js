// 世界上最稳定最强最好的Minecraft基岩版Aternos挂机机器人保活系统
const http = require('http');
const { SERVER_CONFIG } = require('./config');

class KeepAliveServer {
  constructor(bot) {
    this.bot = bot;
    this.server = null;
    this.port = process.env.PORT || 8080;
  }

  // 启动保活服务器
  start() {
    this.server = http.createServer((req, res) => {
      if (req.url === '/status') {
        // 返回机器人状态
        const status = this.bot.getStatus();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(status, null, 2));
      } else if (req.url === '/health') {
        // 健康检查
        const isHealthy = this.bot.status.connected && this.bot.status.spawned;
        res.writeHead(isHealthy ? 200 : 503, { 'Content-Type': 'text/plain' });
        res.end(isHealthy ? 'OK' : 'NOT OK');
      } else {
        // 默认返回欢迎信息
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(`
          <html>
            <head><title>Bedrock AFK Bot</title></head>
            <body>
              <h1>世界上最稳定最强最好的Minecraft基岩版挂机机器人</h1>
              <p>服务器: ${SERVER_CONFIG.host}:${SERVER_CONFIG.port}</p>
              <p>机器人用户名: ${SERVER_CONFIG.username}</p>
              <p>状态: ${this.bot.status.connected ? '在线' : '离线'}</p>
              <p>已运行时间: ${Math.floor(process.uptime())} 秒</p>
              <p>访问 <a href="/status">/status</a> 查看详细状态</p>
              <p>访问 <a href="/health">/health</a> 进行健康检查</p>
            </body>
          </html>
        `);
      }
    });

    this.server.listen(this.port, () => {
      console.log(`保活服务器已在端口 ${this.port} 上启动`);
    });

    // 处理服务器错误
    this.server.on('error', (err) => {
      console.error('保活服务器错误:', err);
    });
  }

  // 停止保活服务器
  stop() {
    if (this.server) {
      this.server.close(() => {
        console.log('保活服务器已停止');
      });
    }
  }
}

module.exports = KeepAliveServer;