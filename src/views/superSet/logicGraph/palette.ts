import type { LogicFunctionMeta, LogicNode, LogicNodeData, LogicNodeType, NodePaletteItem, PortDef } from "./types"

/** 与「逻辑计算」页面 100% 同步的 11 个内置函数定义 */
export const LOGIC_FUNCTIONS: LogicFunctionMeta[] = [
  {
    name: "ABS",
    display: "ABS(x)",
    snippet: "ABS()",
    desc: "绝对值",
    example: "ABS([yc:4] - 50) > 0.03",
    category: "math",
    minArgs: 1,
    maxArgs: 1
  },
  {
    name: "SQRT",
    display: "SQRT(x)",
    snippet: "SQRT()",
    desc: "平方根（如计算视在功率）",
    example: "SQRT(POW([yc:0], 2) + POW([yc:1], 2))",
    category: "math",
    minArgs: 1,
    maxArgs: 1
  },
  {
    name: "POW",
    display: "POW(x,y)",
    snippet: "POW( , )",
    desc: "幂运算 x 的 y 次方",
    example: "POW([yc:0], 2)",
    category: "math",
    minArgs: 2,
    maxArgs: 2
  },
  {
    name: "ROUND",
    display: "ROUND(x)",
    snippet: "ROUND()",
    desc: "四舍五入取整",
    example: "ROUND($agcUnit)",
    category: "round",
    minArgs: 1,
    maxArgs: 1
  },
  {
    name: "FLOOR",
    display: "FLOOR(x)",
    snippet: "FLOOR()",
    desc: "向下取整",
    example: "FLOOR([yc:0] / 10)",
    category: "round",
    minArgs: 1,
    maxArgs: 1
  },
  {
    name: "CEIL",
    display: "CEIL(x)",
    snippet: "CEIL()",
    desc: "向上取整",
    example: "CEIL([yc:0] / 10)",
    category: "round",
    minArgs: 1,
    maxArgs: 1
  },
  {
    name: "MIN",
    display: "MIN(a,b,...)",
    snippet: "MIN( , )",
    desc: "多参数取最小值（常用于上限钳位）",
    example: "MIN($pidOut, 20000)",
    category: "select",
    minArgs: 2,
    maxArgs: 999
  },
  {
    name: "MAX",
    display: "MAX(a,b,...)",
    snippet: "MAX( , )",
    desc: "多参数取最大值（常用于下限钳位）",
    example: "MAX($pidOut, 0)",
    category: "select",
    minArgs: 2,
    maxArgs: 999
  },
  {
    name: "IF",
    display: "IF(c,a,b)",
    snippet: "IF( , , )",
    desc: "条件分支：若 c 为真返回 a，否则返回 b",
    example: "IF([yx:1] == 1, $remoteCmd, $localPlan)",
    category: "select",
    minArgs: 3,
    maxArgs: 3
  },
  {
    name: "RANDOM",
    display: "RANDOM()",
    snippet: "RANDOM()",
    desc: "生成 [0, 1) 随机数（仿真测试可用）",
    example: "50 + (RANDOM() - 0.5) * 0.1",
    category: "math",
    minArgs: 0,
    maxArgs: 0
  },
  {
    name: "SUM",
    display: "SUM(type,start,end)",
    snippet: "SUM(0, 0, 9)",
    desc: "区间测点求和：type 0=遥测 1=遥信 2=电度",
    example: "SUM(0, 10, 29)",
    category: "batch",
    minArgs: 3,
    maxArgs: 3
  }
]

export const POINT_TYPE_OPTIONS = [
  { value: 0, label: "写遥测 (0)" },
  { value: 1, label: "写遥信 (1)" },
  { value: 2, label: "写电度 (2)" },
  { value: 3, label: "遥控 (3)" },
  { value: 4, label: "遥调 (4)" },
  { value: 5, label: "写日志 (5)" },
  { value: 6, label: "浮点遥测1 (6)" },
  { value: 7, label: "浮点遥测2 (7)" },
  { value: 8, label: "浮点遥测3 (8)" },
  { value: 9, label: "浮点遥测4 (9)" }
]

export const NODE_PALETTE: NodePaletteItem[] = [
  // 0. 零基础一分钟积木（像玩游戏一样 10 秒搭出完整控制效果）
  {
    nodeType: "event_if_then",
    category: "starter",
    title: "如果…就…积木",
    desc: "零基础推荐：选一个传感器和目标动作，不用连线就能直接跑",
    badge: "IF-DO",
    kidHint: "就像说一句“如果温度太高，就把风扇打开”",
    width: 272,
    height: 122,
    inputs: [
      { id: "cond", label: "附条件", dataType: "bool" },
      { id: "val", label: "设定值", dataType: "value" }
    ],
    outputs: [{ id: "q", label: "成立", dataType: "bool" }],
    defaultData: {
      ifPointToken: "[yc:0]",
      ifOp: ">",
      ifThreshold: "1000",
      ifDurationMs: 1000,
      ifKeepMode: 1,
      thenPointType: 4,
      thenPointNo: "4",
      thenValue: "500",
      thenLog: "满足条件自动执行动作",
      elseEnabled: false,
      elsePointType: 4,
      elsePointNo: "4",
      elseValue: "0"
    }
  },
  {
    nodeType: "state_flipflop",
    category: "starter",
    title: "记忆自锁开关",
    desc: "记性超好的开关：低于下限开启记住、超过上限才关闭复位",
    badge: "LATCH",
    kidHint: "像水箱补水或充电宝：没电了记住要充，充满了才记住停",
    width: 272,
    height: 126,
    inputs: [
      { id: "setIn", label: "开启", dataType: "bool" },
      { id: "resetIn", label: "关闭", dataType: "bool" }
    ],
    outputs: [
      { id: "on", label: "开信号", dataType: "bool" },
      { id: "off", label: "关信号", dataType: "bool" },
      { id: "state", label: "记忆值", dataType: "value" }
    ],
    defaultData: {
      latchMode: "threshold",
      latchOutVar: "latchState",
      latchPointToken: "[yc:5]",
      latchSetVal: "20",
      latchResetVal: "90",
      latchSetExpr: "[yx:1] == 1",
      latchResetExpr: "[yx:2] == 1",
      latchDuration: 500,
      latchAutoExec: true,
      latchTargetType: 4,
      latchTargetNo: "3",
      latchOnValue: "500",
      latchOffValue: "0"
    }
  },
  {
    nodeType: "sequence_step",
    category: "starter",
    title: "顺序接力流水线",
    desc: "像接力赛或红绿灯：第1步做完等几秒 → 第2步 → 第3步",
    badge: "SEQ",
    kidHint: "先合开关，等1秒再调功率，最后记个日记，绝不抢跑",
    width: 272,
    height: 128,
    inputs: [{ id: "trig", label: "触发", dataType: "bool" }],
    outputs: [],
    defaultData: {
      seqUsed: 1,
      seqCondExpr: "[yx:0] == 1",
      seqDurationMs: 500,
      seqSteps: [
        { label: "第1步: 合闸/准备", waitMs: 0, pointType: 3, pointNo: "0", content: "1" },
        { label: "第2步: 升功率", waitMs: 1000, pointType: 4, pointNo: "4", content: "500" },
        { label: "第3步: 记日志", waitMs: 500, pointType: 5, pointNo: "0", content: "顺序启动完成" }
      ]
    }
  },
  {
    nodeType: "watchdog_heartbeat",
    category: "starter",
    title: "心跳离线卫士",
    desc: "点名小哨兵：若数值一直不动(卡死/断线)超过 N 秒立即告警",
    badge: "GUARD",
    kidHint: "门卫每隔几秒喊一声，对方一直不回应就马上拉响警报",
    width: 256,
    height: 112,
    inputs: [],
    outputs: [{ id: "alarm", label: "告警", dataType: "bool" }],
    defaultData: {
      wdPointToken: "[yc:0]",
      wdTimeoutMs: 10000,
      wdMode: "freeze"
    }
  },
  {
    nodeType: "branch_gate",
    category: "starter",
    title: "步骤分流判官",
    desc: "流程图专用意向门：成立走 YES 执行动作，不成立走 NO 自动进入下一步",
    badge: "BRANCH",
    kidHint: "像闯关路口：答对走上面领奖，答错走下面进入下一关",
    width: 290,
    height: 126,
    inputs: [{ id: "en", label: "进入", dataType: "bool" }],
    outputs: [
      { id: "yes", label: "是 ✓", dataType: "bool" },
      { id: "no", label: "否 →", dataType: "bool" }
    ],
    defaultData: {
      branchCombineMode: "AND",
      branchCondRows: [{ label: "本步条件", content: "[yx:0] == 1", isbool: 1, duration: 0, iskeep: 1 }]
    }
  },

  // 1. 算法与群控聚合
  {
    nodeType: "math_scale",
    category: "compute",
    title: "数值魔法缩放器",
    desc: "把 [0~100] 百分比等比例变成 [0~5000] 功率，自动安全限幅与取整",
    badge: "SCALE",
    kidHint: "像放大镜或比例尺：把小数字按比例放大成设备听得懂的数",
    width: 266,
    height: 118,
    inputs: [{ id: "in", label: "输入", dataType: "value" }],
    outputs: [{ id: "out", label: "结果", dataType: "value" }],
    defaultData: {
      scaleOutVar: "scaledVal",
      scaleInDefault: "[yc:0]",
      scaleInMin: "0",
      scaleInMax: "100",
      scaleOutMin: "0",
      scaleOutMax: "5000",
      scaleClamp: true,
      scaleRound: "round"
    }
  },
  {
    nodeType: "calc_block",
    category: "compute",
    title: "公式与批量聚合",
    desc: "支持全11个规约函数与区间SUM求和，一次定义多行$变量",
    badge: "CALC",
    width: 282,
    height: 122,
    inputs: [{ id: "in1", label: "IN1", dataType: "value" }],
    outputs: [{ id: "out_0", label: "$totalP", dataType: "value" }],
    defaultData: {
      calcInputs: [{ portId: "in1", label: "IN1", defaultExpr: "0" }],
      calcRows: [{ varName: "totalP", expression: "[yc:0] + [yc:2]", desc: "多测点聚合计算" }]
    }
  },
  {
    nodeType: "pid_block",
    category: "compute",
    title: "PID / PI 闭环调节",
    desc: "直选SP/PV测点，内置比例积分与死区限幅",
    badge: "PID",
    width: 268,
    height: 124,
    inputs: [
      { id: "sp", label: "目标", dataType: "value" },
      { id: "pv", label: "实测", dataType: "value" }
    ],
    outputs: [
      { id: "out", label: "输出", dataType: "value" },
      { id: "err", label: "偏差", dataType: "value" }
    ],
    defaultData: {
      pidOutVar: "agcPidOut",
      pidSpDefault: "[yc:4]",
      pidPvDefault: "[yc:0]",
      pidKp: "0.7",
      pidKi: "0.15",
      pidKd: "0",
      pidDeadband: "10",
      pidMin: "0",
      pidMax: "2000"
    }
  },
  {
    nodeType: "droop_curve",
    category: "compute",
    title: "一次调频 / 下垂",
    desc: "支持 P-f 一次调频与 Q-U 无功调压下垂特性",
    badge: "DROOP",
    width: 268,
    height: 124,
    inputs: [
      { id: "meas", label: "实测", dataType: "value" },
      { id: "base", label: "基准", dataType: "value" }
    ],
    outputs: [
      { id: "delta", label: "调功Δ", dataType: "value" },
      { id: "act", label: "越死区", dataType: "bool" }
    ],
    defaultData: {
      droopMode: "pf",
      droopOutVar: "dfPower",
      droopMeasDefault: "[yc:5]",
      droopRated: "50.00",
      droopDbPos: "0.03",
      droopDbNeg: "-0.03",
      droopGain: "1200",
      droopMax: "300",
      droopMin: "-300",
      droopDuration: 200
    }
  },
  {
    nodeType: "lookup_curve",
    category: "compute",
    title: "分段折线查表",
    desc: "自由配置 (X,Y) 拐点，用于 Q-U 曲线、温降或功率限制",
    badge: "CURVE",
    width: 266,
    height: 132,
    inputs: [{ id: "x", label: "输入X", dataType: "value" }],
    outputs: [{ id: "y", label: "输出Y", dataType: "value" }],
    defaultData: {
      lookupOutVar: "curveY",
      lookupXDefault: "[yc:3]",
      lookupPoints: [
        { x: "33.5", y: "450" },
        { x: "34.6", y: "0" },
        { x: "35.4", y: "0" },
        { x: "36.5", y: "-450" }
      ]
    }
  },
  {
    nodeType: "ramp_limit",
    category: "compute",
    title: "爬坡限幅与均分",
    desc: "速率爬坡钳位，支持按 N 台机组均分群调目标",
    badge: "RAMP",
    width: 268,
    height: 124,
    inputs: [
      { id: "target", label: "目标", dataType: "value" },
      { id: "curr", label: "当前", dataType: "value" }
    ],
    outputs: [
      { id: "out", label: "总限", dataType: "value" },
      { id: "unit", label: "单机", dataType: "value" }
    ],
    defaultData: {
      rampOutVar: "agcCmd",
      rampTargetDefault: "1000",
      rampCurrDefault: "[yc:0]",
      rampUpStep: "80",
      rampDownStep: "80",
      rampMin: "0",
      rampMax: "50000",
      unitCount: "100",
      unitFactor: "1"
    }
  },
  {
    nodeType: "time_schedule",
    category: "compute",
    title: "分时/策略计划表",
    desc: "储能削峰填谷、峰谷平分时或条件阶梯目标切换",
    badge: "SCHED",
    width: 274,
    height: 122,
    inputs: [{ id: "in1", label: "参考", dataType: "value" }],
    outputs: [{ id: "out", label: "目标", dataType: "value" }],
    defaultData: {
      schedOutVar: "schedTarget",
      schedRows: [
        { label: "高峰放电", condExpr: "{in1} > 1200", outputExpr: "500" },
        { label: "低谷充电", condExpr: "{in1} < 400", outputExpr: "-500" }
      ],
      schedDefaultExpr: "0"
    }
  },
  {
    nodeType: "selector_mux",
    category: "compute",
    title: "模式优先级切换",
    desc: "远方AGC / 本地计划 / 紧急降载多分支优先级选择",
    badge: "MUX",
    width: 268,
    height: 120,
    inputs: [
      { id: "v1", label: "源1", dataType: "value" },
      { id: "v2", label: "源2", dataType: "value" }
    ],
    outputs: [{ id: "out", label: "选中", dataType: "value" }],
    defaultData: {
      muxOutVar: "modeTarget",
      muxBranches: [
        { label: "紧急闭锁", condExpr: "[yx:2] == 1", valExpr: "0" },
        { label: "远方AGC投入", condExpr: "[yx:1] == 1", valExpr: "{v1}" }
      ],
      muxDefaultExpr: "{v2}"
    }
  },
  {
    nodeType: "deadband_ctrl",
    category: "compute",
    title: "防逆流与死区调功",
    desc: "自动计算 目标=上限报警-稳定间隔，±死区(如5kW)内禁止调节PCS并监测逆功率",
    badge: "DB-P",
    kidHint: "就像稳稳控温：在目标±5kW舒适区内绝不乱调，超出上限立刻保护",
    width: 296,
    height: 128,
    inputs: [
      { id: "sysP", label: "系统P", dataType: "value" },
      { id: "limit", label: "上限", dataType: "value" }
    ],
    outputs: [
      { id: "target", label: "目标P", dataType: "value" },
      { id: "needAdj", label: "调功", dataType: "bool" },
      { id: "revAlarm", label: "逆功", dataType: "bool" }
    ],
    defaultData: {
      dbOutVar: "pcsTarget",
      dbSysPoint: "[yc:1]",
      dbLimitExpr: "[yc:2]",
      dbMarginExpr: "[yc:3]",
      dbCurrPcsExpr: "[yc:4]",
      dbDeadband: "5",
      dbCalcMode: "target_direct",
      dbKp: "1",
      dbMinOut: "-500",
      dbMaxOut: "500",
      dbDurationMs: 500
    }
  },

  // 2. 条件判据与滞回保护
  {
    nodeType: "cond_matrix",
    category: "condition",
    title: "复合条件矩阵",
    desc: "直选转发遥信/遥测生成多条 C# 判据，支持批量生成",
    badge: "COND",
    width: 282,
    height: 126,
    inputs: [
      { id: "in1", label: "传1", dataType: "any" },
      { id: "in2", label: "传2", dataType: "any" }
    ],
    outputs: [{ id: "out", label: "通过", dataType: "bool" }],
    defaultData: {
      condRows: [
        { label: "并网运行", content: "[yx:0] == 1", isbool: 1, duration: 500, iskeep: 1 },
        { label: "远方允许", content: "[yx:1] == 1", isbool: 1, duration: 500, iskeep: 1 }
      ],
      combineMode: "AND",
      customLogic: "#1 && #2"
    }
  },
  {
    nodeType: "hysteresis_cmp",
    category: "condition",
    title: "滞回越限比较",
    desc: "直选电压/SOC/温度测点，上下限防抖动带回差比较",
    badge: "HYST",
    width: 260,
    height: 124,
    inputs: [{ id: "in", label: "实测", dataType: "value" }],
    outputs: [
      { id: "hi", label: "越上", dataType: "bool" },
      { id: "lo", label: "越下", dataType: "bool" },
      { id: "ok", label: "正常", dataType: "bool" }
    ],
    defaultData: {
      hystInputDefault: "[yc:3]",
      hiLimit: "36.2",
      loLimit: "33.8",
      hystBand: "0.3",
      duration: 1500,
      isbool: 0,
      iskeep: 1
    }
  },
  {
    nodeType: "bms_zone",
    category: "condition",
    title: "BMS 充放四区管家",
    desc: "支持电压/SOC双模切换，自动划分能充放/仅放/仅充/10%强充4区间",
    badge: "BMS",
    kidHint: "电池电量小分拣：满电只放、没电停放、过低强制10%回充",
    width: 296,
    height: 148,
    inputs: [
      { id: "volt", label: "电压", dataType: "value" },
      { id: "soc", label: "SOC", dataType: "value" }
    ],
    outputs: [
      { id: "canBoth", label: "可充放", dataType: "bool" },
      { id: "onlyDis", label: "仅可放", dataType: "bool" },
      { id: "onlyChg", label: "仅可充", dataType: "bool" },
      { id: "mustChg", label: "强充10%", dataType: "bool" },
      { id: "rechPow", label: "回充P", dataType: "value" }
    ],
    defaultData: {
      bmsOutVar: "bmsRechP",
      bmsModeSwitchExpr: "[yx:11] == 1",
      bmsVoltToken: "[yc:5]",
      bmsSocToken: "[yc:6]",
      bmsChgCutV: "820",
      bmsDisCutV: "680",
      bmsRechV: "650",
      bmsChgCutSoc: "95",
      bmsDisCutSoc: "15",
      bmsRechSoc: "10",
      bmsRatedPower: "500",
      bmsRechPct: "10",
      bmsChgSign: -1,
      bmsDurationMs: 500
    }
  },
  {
    nodeType: "edge_pulse",
    category: "condition",
    title: "瞬间变化侦探",
    desc: "专门抓拍开关变位(0→1上升沿 / 1→0下降沿)或数值突变瞬间",
    badge: "PULSE",
    kidHint: "只在“刚刚发生改变的那一瞬间”叮咚响一次",
    width: 252,
    height: 110,
    inputs: [{ id: "in", label: "监测", dataType: "any" }],
    outputs: [{ id: "q", label: "脉冲", dataType: "bool" }],
    defaultData: {
      pulsePointToken: "[yx:0]",
      pulseEdge: "rise",
      pulseDuration: 0
    }
  },
  {
    nodeType: "timer_edge",
    category: "condition",
    title: "延时防抖定时器",
    desc: "CODESYS TON风格：配置持续保持/瞬时防抖时间(ms)",
    badge: "TON",
    width: 244,
    height: 108,
    inputs: [{ id: "in", label: "触发", dataType: "any" }],
    outputs: [{ id: "q", label: "延时", dataType: "bool" }],
    defaultData: {
      timerCondDefault: "[yx:0] == 1",
      timerDuration: 2000,
      timerMode: "keep",
      timerIsBool: 1
    }
  },

  // 3. 逻辑组合门
  {
    nodeType: "logic_gate",
    category: "gate",
    title: "多路逻辑门",
    desc: "2~6 路布尔信号 AND / OR / XOR / NOT 组合",
    badge: "GATE",
    width: 212,
    height: 112,
    inputs: [
      { id: "in1", label: "I1", dataType: "bool" },
      { id: "in2", label: "I2", dataType: "bool" }
    ],
    outputs: [{ id: "out", label: "输出", dataType: "bool" }],
    defaultData: { gateType: "AND", gateInputCount: 2 }
  },

  // 4. 策略与群控批量下发
  {
    nodeType: "dispatch_exec",
    category: "output",
    title: "策略与群控下发",
    desc: "支持遥测/遥信/遥控/遥调/浮点遥测及100台逆变器群控",
    badge: "EXEC",
    width: 284,
    height: 132,
    inputs: [{ id: "trig", label: "触发", dataType: "bool" }],
    outputs: [],
    defaultData: {
      used: 1,
      trigCombineMode: "AND",
      inlineCondExpr: "",
      insRows: [
        { label: "遥调目标", pointType: 4, pointNo: "0", content: "{V1}", intervalBefore: 0, intervalAfter: 0 },
        {
          label: "调度日志",
          pointType: 5,
          pointNo: "0",
          content: "AGC群控指令下发",
          intervalBefore: 50,
          intervalAfter: 0
        }
      ]
    }
  },

  // 5. 辅助参考与分区标注
  {
    nodeType: "var_ref",
    category: "aux",
    title: "跨区变量引用",
    desc: "在复杂大图中跨区复用已定义的 $变量",
    badge: "$Ref",
    width: 192,
    height: 76,
    inputs: [],
    outputs: [{ id: "out", label: "值", dataType: "value" }],
    defaultData: { varName: "totalP" }
  },
  {
    nodeType: "point_ref",
    category: "aux",
    title: "单点参考块",
    desc: "可选：单独将某个测点摆放到画布连线",
    badge: "PT",
    width: 208,
    height: 80,
    inputs: [],
    outputs: [{ id: "out", label: "值", dataType: "value" }],
    defaultData: { pointType: "yc", pointNo: 0 }
  },
  {
    nodeType: "group_note",
    category: "note",
    title: "功能分区框",
    desc: "在无限画布上划定 AGC / AVC / 调频 / 储能区域",
    badge: "分区",
    width: 440,
    height: 250,
    inputs: [],
    outputs: [],
    defaultData: { noteText: "控制功能区", noteColor: "#0284c7" }
  }
]

// 兼容旧版或快捷导入的隐藏/基础模板定义
export const LEGACY_NODE_TEMPLATES: Record<
  string,
  Omit<NodePaletteItem, "category" | "desc" | "badge"> & { category: NodePaletteItem["category"] }
> = {
  point_bundle: {
    nodeType: "point_bundle",
    category: "aux",
    title: "测点采集组",
    width: 248,
    height: 112,
    inputs: [],
    outputs: [{ id: "out_0", label: "$p1", dataType: "value" }],
    defaultData: { bundleItems: [{ alias: "p1", pointType: "yc", pointNo: 0, desc: "测点1" }] }
  },
  const_val: {
    nodeType: "const_val",
    category: "aux",
    title: "常量输入",
    width: 176,
    height: 76,
    inputs: [],
    outputs: [{ id: "out", label: "值", dataType: "value" }],
    defaultData: { constValue: "100" }
  },
  var_def: {
    nodeType: "var_def",
    category: "aux",
    title: "定义变量",
    width: 204,
    height: 88,
    inputs: [{ id: "in", label: "表达式", dataType: "value" }],
    outputs: [{ id: "out", label: "$引用", dataType: "value" }],
    defaultData: { varName: "val1", varDesc: "计算变量", constValue: "0" }
  },
  math_op: {
    nodeType: "math_op",
    category: "compute",
    title: "四则运算",
    width: 196,
    height: 98,
    inputs: [
      { id: "a", label: "A", dataType: "value" },
      { id: "b", label: "B", dataType: "value" }
    ],
    outputs: [{ id: "out", label: "结果", dataType: "value" }],
    defaultData: { operator: "+", inlineB: "0" }
  },
  math_func: {
    nodeType: "math_func",
    category: "compute",
    title: "函数计算",
    width: 210,
    height: 102,
    inputs: [
      { id: "a", label: "X / C", dataType: "value" },
      { id: "b", label: "Y / A", dataType: "value" }
    ],
    outputs: [{ id: "out", label: "结果", dataType: "value" }],
    defaultData: { funcName: "ABS", inlineParam2: "0", inlineParam3: "0", sumType: 0, sumStart: 0, sumEnd: 5 }
  },
  expr_box: {
    nodeType: "expr_box",
    category: "compute",
    title: "公式框",
    width: 224,
    height: 88,
    inputs: [],
    outputs: [{ id: "out", label: "结果", dataType: "value" }],
    defaultData: { exprContent: "[yc:0] * 0.95" }
  },
  compare: {
    nodeType: "compare",
    category: "condition",
    title: "比较判断",
    width: 204,
    height: 98,
    inputs: [
      { id: "a", label: "左值", dataType: "value" },
      { id: "b", label: "阈值", dataType: "value" }
    ],
    outputs: [{ id: "out", label: "条件", dataType: "bool" }],
    defaultData: { compareOp: ">", compareRight: "500", isbool: 0, duration: 1000, iskeep: 1 }
  },
  condition_out: {
    nodeType: "condition_out",
    category: "condition",
    title: "条件参数",
    width: 204,
    height: 92,
    inputs: [{ id: "in", label: "条件", dataType: "bool" }],
    outputs: [{ id: "out", label: "C#", dataType: "bool" }],
    defaultData: { isbool: 1, duration: 1000, iskeep: 1 }
  },
  strategy_seq: {
    nodeType: "strategy_seq",
    category: "output",
    title: "策略触发器",
    width: 196,
    height: 96,
    inputs: [{ id: "cond", label: "触发条件", dataType: "bool" }],
    outputs: [{ id: "exec", label: "执行序列", dataType: "action" }],
    defaultData: { used: 1 }
  },
  instruction_out: {
    nodeType: "instruction_out",
    category: "output",
    title: "执行指令",
    width: 222,
    height: 108,
    inputs: [
      { id: "trigger", label: "触发", dataType: "action" },
      { id: "val", label: "设定值", dataType: "value" }
    ],
    outputs: [],
    defaultData: { insPointType: 0, insPointNo: "0", insContent: "1", intervalBefore: 0, intervalAfter: 0 }
  }
}

export const CATEGORY_META: Record<string, { label: string; color: string; bg: string }> = {
  starter: { label: "★ 一分钟趣味积木 (推荐)", color: "#0284c7", bg: "#f0f9ff" },
  compute: { label: "1. 魔法计算与调功算法", color: "#4f46e5", bg: "#eef2ff" },
  condition: { label: "2. 哨兵条件与变位侦探", color: "#d97706", bg: "#fffbeb" },
  gate: { label: "3. 逻辑拼接积木", color: "#0f766e", bg: "#f0fdfa" },
  output: { label: "4. 动作指令与百台群控", color: "#dc2626", bg: "#fef2f2" },
  aux: { label: "5. 复用标签与单点", color: "#0369a1", bg: "#f0f9ff" },
  note: { label: "6. 无限画布分区", color: "#475569", bg: "#f8fafc" }
}

let nodeSeq = 1
export function genId(prefix = "n"): string {
  return `${prefix}_${Date.now().toString(36)}_${(nodeSeq++).toString(36)}`
}

/** 根据节点配置动态同步端口，保证大量批量行时卡片高度紧凑、标签精简不遮挡 */
export function syncNodePortsAndSize(node: LogicNode, connectedInPortIds?: Set<string>): LogicNode {
  if (node.nodeType === "point_bundle") {
    const items = node.data.bundleItems && node.data.bundleItems.length > 0 ? node.data.bundleItems : []
    node.inputs = []
    node.outputs = items.map((item, idx) => ({
      id: `out_${idx}`,
      label: item.alias ? `$${item.alias}` : `P${idx + 1}`,
      dataType: "value"
    }))
    node.height = Math.max(96, 56 + Math.min(8, node.outputs.length) * 24)
  } else if (node.nodeType === "calc_block") {
    const inDefs = node.data.calcInputs || []
    const rows = node.data.calcRows || []
    node.inputs = inDefs.map((inp, idx) => ({
      id: inp.portId || `in${idx + 1}`,
      label: inp.label || `IN${idx + 1}`,
      dataType: "value"
    }))
    node.outputs = rows.map((r, idx) => ({
      id: `out_${idx}`,
      label: r.varName ? `$${r.varName}` : `OUT${idx + 1}`,
      dataType: "value"
    }))
    const maxPins = Math.max(node.inputs.length, node.outputs.length, 2)
    node.height = Math.max(112, 62 + Math.min(8, maxPins) * 24)
  } else if (node.nodeType === "logic_gate") {
    const count = Math.min(6, Math.max(1, node.data.gateType === "NOT" ? 1 : Number(node.data.gateInputCount ?? 2)))
    node.data.gateInputCount = count
    const inputs: PortDef[] = []
    for (let i = 0; i < count; i++) {
      inputs.push({ id: `in${i + 1}`, label: `I${i + 1}`, dataType: "bool" })
    }
    node.inputs = inputs
    node.outputs = [{ id: "out", label: "输出", dataType: "bool" }]
    node.height = Math.max(92, 50 + count * 24)
  } else if (node.nodeType === "cond_matrix") {
    const rowCount = (node.data.condRows || []).length
    node.height = Math.max(116, 72 + Math.min(4, rowCount) * 18)
  } else if (node.nodeType === "dispatch_exec") {
    const rows = node.data.insRows || []
    const joined = rows.map((r) => String(r.content || "")).join(" ")
    const showV1 =
      /\{(?:v1|val1)\}/i.test(joined) || Boolean(node.data.execShowV1) || Boolean(connectedInPortIds?.has("val1"))
    const showV2 =
      /\{(?:v2|val2)\}/i.test(joined) || Boolean(node.data.execShowV2) || Boolean(connectedInPortIds?.has("val2"))
    const inputs: PortDef[] = [{ id: "trig", label: "触发", dataType: "bool" }]
    if (showV1) inputs.push({ id: "val1", label: "数值1", dataType: "value" })
    if (showV2) inputs.push({ id: "val2", label: "数值2", dataType: "value" })
    node.inputs = inputs
    node.width = Math.max(node.width || 284, 284)
    node.height = Math.max(122, 68 + Math.min(4, rows.length) * 18)
  } else if (node.nodeType === "time_schedule") {
    const rowCount = (node.data.schedRows || []).length
    node.height = Math.max(116, 68 + Math.min(4, rowCount) * 18)
  } else if (node.nodeType === "selector_mux") {
    const rowCount = (node.data.muxBranches || []).length
    node.height = Math.max(116, 68 + Math.min(4, rowCount) * 18)
  } else if (node.nodeType === "lookup_curve") {
    node.height = 132
  } else if (node.nodeType === "timer_edge" || node.nodeType === "edge_pulse") {
    node.height = 110
  } else if (node.nodeType === "event_if_then") {
    node.height = node.data.elseEnabled ? 136 : 122
  } else if (node.nodeType === "state_flipflop") {
    node.height = 128
  } else if (node.nodeType === "sequence_step") {
    const stepCount = (node.data.seqSteps || []).length
    node.height = Math.max(120, 68 + Math.min(4, stepCount) * 18)
  } else if (node.nodeType === "watchdog_heartbeat") {
    node.height = 112
  } else if (node.nodeType === "math_scale") {
    node.height = 118
  } else if (node.nodeType === "branch_gate") {
    node.inputs = [{ id: "en", label: "进入", dataType: "bool" }]
    node.outputs = [
      { id: "yes", label: "是 ✓", dataType: "bool" },
      { id: "no", label: "否 →", dataType: "bool" }
    ]
    node.width = Math.max(node.width || 290, 290)
    const rowCount = (node.data.branchCondRows || []).length
    node.height = Math.max(114, 70 + Math.min(4, rowCount) * 18)
  } else if (node.nodeType === "deadband_ctrl") {
    node.inputs = [
      { id: "sysP", label: "系统P", dataType: "value" },
      { id: "limit", label: "上限", dataType: "value" }
    ]
    node.outputs = [
      { id: "target", label: "目标P", dataType: "value" },
      { id: "needAdj", label: "调功", dataType: "bool" },
      { id: "revAlarm", label: "逆功", dataType: "bool" }
    ]
    node.width = Math.max(node.width || 296, 296)
    node.height = 128
  } else if (node.nodeType === "bms_zone") {
    node.inputs = [
      { id: "volt", label: "电压", dataType: "value" },
      { id: "soc", label: "SOC", dataType: "value" }
    ]
    node.outputs = [
      { id: "canBoth", label: "可充放", dataType: "bool" },
      { id: "onlyDis", label: "仅可放", dataType: "bool" },
      { id: "onlyChg", label: "仅可充", dataType: "bool" },
      { id: "mustChg", label: "强充10%", dataType: "bool" },
      { id: "rechPow", label: "回充P", dataType: "value" }
    ]
    node.width = Math.max(node.width || 296, 296)
    node.height = 148
  }
  return node
}

export function createNodeFromType(
  nodeType: LogicNodeType,
  x: number,
  y: number,
  overrideData?: Partial<LogicNodeData>,
  overrideTitle?: string
): LogicNode {
  const tpl =
    NODE_PALETTE.find((item) => item.nodeType === nodeType) || LEGACY_NODE_TEMPLATES[nodeType] || NODE_PALETTE[0]
  const node: LogicNode = {
    id: genId("node"),
    nodeType: tpl.nodeType,
    category: tpl.category,
    title: overrideTitle || tpl.title,
    x: Math.round(x),
    y: Math.round(y),
    width: tpl.width,
    height: tpl.height,
    zIndex: tpl.nodeType === "group_note" ? 0 : 2,
    inputs: tpl.inputs.map((p) => ({ ...p })),
    outputs: tpl.outputs.map((p) => ({ ...p })),
    data: JSON.parse(JSON.stringify({ ...tpl.defaultData, ...(overrideData || {}) }))
  }
  return syncNodePortsAndSize(node)
}
