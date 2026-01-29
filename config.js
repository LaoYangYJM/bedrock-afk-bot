// 世界上最稳定最强最好的Minecraft基岩版Aternos挂机机器人配置文件
require('dotenv').config();

// 服务器配置
const SERVER_CONFIG = {
  host: process.env.SERVER_HOST || 'LaoYangYJM.aternos.me',
  port: parseInt(process.env.SERVER_PORT) || 33208,
  username: process.env.BOT_USERNAME || 'AFK_Bot_' + Math.floor(Math.random() * 10000),
  version: process.env.PROTOCOL_VERSION || '1.20.70', // 支持最新基岩版
  maxRetries: parseInt(process.env.MAX_RETRIES) || 10,
  retryDelay: parseInt(process.env.RETRY_DELAY) || 15000, // 15秒重连间隔
  keepAliveInterval: parseInt(process.env.KEEP_ALIVE_INTERVAL) || 30000, // 30秒心跳包
  moveInterval: parseInt(process.env.MOVE_INTERVAL) || 10000, // 10秒移动一次
  lookInterval: parseInt(process.env.LOOK_INTERVAL) || 5000, // 5秒转向一次
};

// 机器人行为配置
const BEHAVIOR_CONFIG = {
  // 移动动作列表
  movementActions: ['forward', 'back', 'left', 'right', 'jump'],
  // 视角变化范围
  viewRange: {
    minPitch: -90,
    maxPitch: 90,
    minYaw: -180,
    maxYaw: 180
  },
  // 是否启用随机移动
  enableRandomMovement: true,
  // 是否启用随机视角
  enableRandomLook: true,
  // 是否启用跳跃
  enableJumping: true,
  // 是否启用疾跑
  enableSprinting: true
};

// 日志配置
const LOG_CONFIG = {
  level: process.env.LOG_LEVEL || 'info', // info, debug, warn, error
  timestamp: true,
  colors: true
};

// 导出所有配置
module.exports = {
  SERVER_CONFIG,
  BEHAVIOR_CONFIG,
  LOG_CONFIG
};