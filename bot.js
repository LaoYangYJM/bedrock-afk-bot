// 世界上最稳定最强最好的Minecraft基岩版Aternos挂机机器人核心逻辑
const bedrock = require('bedrock-protocol');
const { SERVER_CONFIG, BEHAVIOR_CONFIG, LOG_CONFIG } = require('./config');

class BedrockAFKBot {
  constructor() {
    this.client = null;
    this.connected = false;
    this.retries = 0;
    this.position = { x: 0, y: 0, z: 0 };
    this.rotation = { yaw: 0, pitch: 0 };
    this.movementInterval = null;
    this.lookInterval = null;
    this.keepAliveInterval = null;
    this.lastKeepAlive = Date.now();
    
    // 机器人状态
    this.status = {
      connected: false,
      loggedIn: false,
      spawned: false,
      health: 20,
      food: 20,
      position: { x: 0, y: 0, z: 0 }
    };
  }

  // 连接到服务器
  connect() {
    try {
      this.log('正在连接到服务器...', 'info');
      
      this.client = bedrock.createClient({
        host: SERVER_CONFIG.host,
        port: SERVER_CONFIG.port,
        username: SERVER_CONFIG.username,
        version: SERVER_CONFIG.version
      });

      this.setupEventHandlers();
    } catch (error) {
      this.log(`连接失败: ${error.message}`, 'error');
      this.handleDisconnection();
    }
  }

  // 设置事件处理器
  setupEventHandlers() {
    // 连接成功
    this.client.on('join', () => {
      this.log('成功连接到服务器!', 'info');
      this.connected = true;
      this.retries = 0;
      this.status.connected = true;
      
      // 启动各种定时器
      this.startKeepAlive();
      this.startMovement();
      this.startLooking();
    });

    // 登录成功
    this.client.on('resource_packs_info', (packet) => {
      this.log('登录成功，发送资源包响应', 'info');
      this.client.write('resource_pack_client_response', {
        response_status: 'completed',
        resourcepackids: []
      });
    });

    // 玩家加入游戏
    this.client.on('play_status', (packet) => {
      if (packet.status === 'player_spawn') {
        this.log('玩家已生成，开始挂机模式', 'info');
        this.status.spawned = true;
        
        // 获取初始位置
        this.client.on('move_player', (packet) => {
          this.position = { x: packet.x, y: packet.y, z: packet.z };
          this.rotation = { yaw: packet.yaw, pitch: packet.pitch };
          this.status.position = { ...this.position };
        });
      }
    });

    // 接收玩家位置更新
    this.client.on('player_position_and_rotation', (packet) => {
      this.position = { x: packet.x, y: packet.y, z: packet.z };
      this.rotation = { yaw: packet.yaw, pitch: packet.pitch };
      this.status.position = { ...this.position };
    });

    // 接收心跳包
    this.client.on('server_to_client_handshake', () => {
      this.lastKeepAlive = Date.now();
    });

    // 接收实体移动
    this.client.on('move_entity_delta', (packet) => {
      if (packet.runtime_entity_id === this.client.entityId) {
        if (packet.x !== undefined) this.position.x = packet.x;
        if (packet.y !== undefined) this.position.y = packet.y;
        if (packet.z !== undefined) this.position.z = packet.z;
      }
    });

    // 接收动画数据
    this.client.on('animate', (packet) => {
      if (packet.runtime_entity_id === this.client.entityId) {
        this.log(`收到动画: ${packet.action}`, 'debug');
      }
    });

    // 接收聊天消息
    this.client.on('text', (packet) => {
      this.log(`服务器消息: ${packet.message}`, 'info');
    });

    // 错误处理
    this.client.on('error', (error) => {
      this.log(`客户端错误: ${error.message}`, 'error');
      this.handleDisconnection();
    });

    // 断开连接
    this.client.on('close', () => {
      this.log('连接已关闭', 'warn');
      this.handleDisconnection();
    });

    // 数据包接收
    this.client.on('packet', (packet) => {
      // 记录心跳包时间
      if (packet.name === 'server_to_client_handshake' || 
          packet.name === 'pong') {
        this.lastKeepAlive = Date.now();
      }
      
      if (LOG_CONFIG.level === 'debug') {
        this.log(`收到数据包: ${packet.name}`, 'debug');
      }
    });
  }

  // 开始心跳保持连接
  startKeepAlive() {
    if (this.keepAliveInterval) clearInterval(this.keepAliveInterval);
    
    this.keepAliveInterval = setInterval(() => {
      if (this.connected && this.client) {
        try {
          // 发送ping包维持连接
          this.client.queue('tick_sync', {
            request_time: BigInt(Date.now()),
            response_time: BigInt(Date.now())
          });
          
          // 检查上次心跳时间
          const timeSinceLastKeepAlive = Date.now() - this.lastKeepAlive;
          if (timeSinceLastKeepAlive > SERVER_CONFIG.keepAliveInterval * 2) {
            this.log('检测到心跳超时，可能已断线', 'warn');
            this.handleDisconnection();
          }
        } catch (error) {
          this.log(`心跳包发送失败: ${error.message}`, 'error');
        }
      }
    }, SERVER_CONFIG.keepAliveInterval);
  }

  // 开始随机移动
  startMovement() {
    if (!BEHAVIOR_CONFIG.enableRandomMovement) return;
    
    if (this.movementInterval) clearInterval(this.movementInterval);
    
    this.movementInterval = setInterval(() => {
      if (this.connected && this.status.spawned && this.client) {
        try {
          this.performRandomMovement();
        } catch (error) {
          this.log(`移动操作失败: ${error.message}`, 'error');
        }
      }
    }, SERVER_CONFIG.moveInterval);
  }

  // 开始随机转向
  startLooking() {
    if (!BEHAVIOR_CONFIG.enableRandomLook) return;
    
    if (this.lookInterval) clearInterval(this.lookInterval);
    
    this.lookInterval = setInterval(() => {
      if (this.connected && this.status.spawned && this.client) {
        try {
          this.performRandomLook();
        } catch (error) {
          this.log(`转向操作失败: ${error.message}`, 'error');
        }
      }
    }, SERVER_CONFIG.lookInterval);
  }

  // 执行随机移动
  performRandomMovement() {
    if (!BEHAVIOR_CONFIG.enableRandomMovement) return;
    
    const action = BEHAVIOR_CONFIG.movementActions[
      Math.floor(Math.random() * BEHAVIOR_CONFIG.movementActions.length)
    ];
    
    // 50%概率疾跑
    const shouldSprint = BEHAVIOR_CONFIG.enableSprinting && Math.random() > 0.5;
    
    // 30%概率跳跃
    const shouldJump = BEHAVIOR_CONFIG.enableJumping && Math.random() > 0.7;
    
    this.log(`执行移动: ${action}${shouldSprint ? ', 疾跑' : ''}${shouldJump ? ', 跳跃' : ''}`, 'debug');
    
    // 发送移动控制状态
    this.client.queue('player_action', {
      action_id: shouldJump ? 1 /* START_JUMPING */ : 0, // 根据实际情况调整
      block_position: { x: 0, y: 0, z: 0 },
      face: 1
    });
    
    // 如果启用跳跃
    if (shouldJump) {
      setTimeout(() => {
        this.client.queue('player_action', {
          action_id: 2, // STOP_JUMPING
          block_position: { x: 0, y: 0, z: 0 },
          face: 1
        });
      }, 500);
    }
  }

  // 执行随机转向
  performRandomLook() {
    if (!BEHAVIOR_CONFIG.enableRandomLook) return;
    
    const newRotation = {
      yaw: Math.random() * (BEHAVIOR_CONFIG.viewRange.maxYaw - BEHAVIOR_CONFIG.viewRange.minYaw) + BEHAVIOR_CONFIG.viewRange.minYaw,
      pitch: Math.random() * (BEHAVIOR_CONFIG.viewRange.maxPitch - BEHAVIOR_CONFIG.viewRange.minPitch) + BEHAVIOR_CONFIG.viewRange.minPitch
    };
    
    this.rotation = newRotation;
    
    // 发送视角改变
    this.client.queue('move_player', {
      runtime_entity_id: this.client.entityId || 1,
      x: this.position.x,
      y: this.position.y,
      z: this.position.z,
      yaw: newRotation.yaw,
      pitch: newRotation.pitch,
      head_yaw: newRotation.yaw,
      mode: 0, // TELEPORT
      on_ground: true,
      riding_runtime_entity_id: 0,
      tick: BigInt(Date.now())
    });
    
    this.log(`转向至: yaw=${newRotation.yaw.toFixed(2)}, pitch=${newRotation.pitch.toFixed(2)}`, 'debug');
  }

  // 处理断线重连
  handleDisconnection() {
    this.connected = false;
    this.status.connected = false;
    this.status.spawned = false;
    
    // 清除所有定时器
    if (this.movementInterval) clearInterval(this.movementInterval);
    if (this.lookInterval) clearInterval(this.lookInterval);
    if (this.keepAliveInterval) clearInterval(this.keepAliveInterval);
    
    this.movementInterval = null;
    this.lookInterval = null;
    this.keepAliveInterval = null;
    
    if (this.retries < SERVER_CONFIG.maxRetries) {
      this.retries++;
      this.log(`准备第 ${this.retries}/${SERVER_CONFIG.maxRetries} 次重连...`, 'warn');
      
      setTimeout(() => {
        this.connect();
      }, SERVER_CONFIG.retryDelay);
    } else {
      this.log('达到最大重试次数，停止重连', 'error');
    }
  }

  // 发送聊天消息
  sendChat(message) {
    if (this.connected && this.client) {
      this.client.queue('text', {
        type: 'chat',
        needs_translation: false,
        source_name: this.client.username,
        message,
        xuid: '',
        platform_chat_id: ''
      });
    }
  }

  // 获取机器人状态
  getStatus() {
    return {
      ...this.status,
      retries: this.retries,
      connected: this.connected,
      position: { ...this.position },
      rotation: { ...this.rotation }
    };
  }

  // 日志输出
  log(message, level = 'info') {
    if (LOG_CONFIG.level === 'debug' || 
        (level !== 'debug' && 
         (LOG_CONFIG.level === 'info' || 
          (level === 'warn' && LOG_CONFIG.level !== 'error') ||
          level === 'error'))) {
      
      const timestamp = LOG_CONFIG.timestamp ? `[${new Date().toISOString()}] ` : '';
      const levelText = LOG_CONFIG.colors ? 
        level === 'error' ? '\x1b[31m' : 
        level === 'warn' ? '\x1b[33m' : 
        level === 'debug' ? '\x1b[36m' : '\x1b[32m' : '';
      const resetColor = LOG_CONFIG.colors ? '\x1b[0m' : '';
      
      console.log(`${timestamp}${levelText}[BedrockAFKBot] ${message}${resetColor}`);
    }
  }

  // 关闭机器人
  disconnect() {
    this.connected = false;
    
    // 清除所有定时器
    if (this.movementInterval) clearInterval(this.movementInterval);
    if (this.lookInterval) clearInterval(this.lookInterval);
    if (this.keepAliveInterval) clearInterval(this.keepAliveInterval);
    
    // 断开客户端连接
    if (this.client) {
      try {
        this.client.end();
      } catch (error) {
        this.log(`断开连接时出错: ${error.message}`, 'error');
      }
    }
    
    this.log('机器人已断开连接', 'info');
  }
}

module.exports = BedrockAFKBot;