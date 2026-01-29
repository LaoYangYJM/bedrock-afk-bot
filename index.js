// 世界上最稳定最强最好的Minecraft基岩版Aternos挂机机器人主程序
const BedrockAFKBot = require('./bot');
const KeepAliveServer = require('./keepalive');
const { SERVER_CONFIG } = require('./config');

// 创建机器人实例
const bot = new BedrockAFKBot();

// 创建保活服务器实例
const keepAliveServer = new KeepAliveServer(bot);

// 处理进程信号
process.on('SIGINT', () => {
  console.log('\n收到中断信号，正在优雅关闭...');
  bot.disconnect();
  keepAliveServer.stop();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n收到终止信号，正在关闭...');
  bot.disconnect();
  keepAliveServer.stop();
  process.exit(0);
});

// 处理未捕获异常
process.on('uncaughtException', (err) => {
  console.error('未捕获异常:', err);
  bot.disconnect();
  keepAliveServer.stop();
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('未处理的Promise拒绝:', reason);
  bot.disconnect();
  keepAliveServer.stop();
  process.exit(1);
});

// 启动保活服务器
keepAliveServer.start();

// 连接到Minecraft服务器
console.log('正在启动世界上最稳定最强最好的Minecraft基岩版挂机机器人...');
console.log(`目标服务器: ${SERVER_CONFIG.host}:${SERVER_CONFIG.port}`);
console.log(`机器人用户名: ${SERVER_CONFIG.username}`);
console.log('协议版本:', SERVER_CONFIG.version);
console.log('------------------------');

bot.connect();

// 定期打印状态
setInterval(() => {
  const status = bot.getStatus();
  if (status.connected) {
    console.log(`[状态更新] 在线 - 位置: (${status.position.x.toFixed(2)}, ${status.position.y.toFixed(2)}, ${status.position.z.toFixed(2)}) - 已运行 ${Math.floor(process.uptime())} 秒`);
  }
}, 60000); // 每分钟打印一次