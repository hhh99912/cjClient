// 光伏通讯采集仿真虚拟数据库与实时引擎 (仅测试模式使用，临时持久存储于 localStorage)

const STORAGE_KEY = "pskx_pv_mock_db_v1"

export interface MockChanType {
  通道类型号: number
  通道类型名: string
  通道类型库文件: string
}

export interface MockProtocol {
  规约号: number
  规约名: string
  规约库文件: string
  自定义参数: string
}

export interface MockChannel {
  通道号: number
  通道名称: string
  是否使用: number
  波特率: number
  数据位: number
  校验位: number
  停止位: number
  通道地址: string
  通道类型号: number
  线程组号: number
}

export interface MockDevice {
  装置序号: number
  装置名称: string
  装置地址: number
  通道号1: number
  规约号: number
  是否使用: number
  点表号: number | null
  遥测数: number
  遥信数: number
  遥控数: number
  遥脉数: number
  同步时间间隔: number
  重试次数: number
  召全数据间隔: number
  召电度间隔: number
  等待数据时间: number
  招收方式: number
  最大通讯错误次数: number
}

export interface MockPointTable {
  点表号: number
  点表名称: string
}

export interface MockYcPoint {
  遥测点: number
  遥测名称: string
  遥测系数: number
  遥测单位: string
}

export interface MockYxPoint {
  遥信点: number
  遥信名称: string
}

export interface MockYdPoint {
  电度点: number
  电度名称: string
  电度系数: number
  电度单位: string
}

export interface MockYkPoint {
  遥控点: number
  遥控名称: string
}

export interface MockPointDetails {
  ycList: MockYcPoint[]
  yxList: MockYxPoint[]
  ydList: MockYdPoint[]
  ykList: MockYkPoint[]
}

export interface MockForwardYc {
  转发遥测号: number
  来源装置号: number
  来源遥测号: number
  转发系数: number
  遥测等级: number
}

export interface MockForwardYx {
  转发遥信号: number
  来源装置号: number
  来源遥信号: number
  是否取反: number
}

export interface MockForwardDd {
  转发电度号: number
  来源装置号: number
  来源电度号: number
  转发系数: number
}

export interface MockForwardYk {
  转发遥控号: number
  来源装置号: number
  来源遥控号: number
}

export interface MockForwardConfig {
  zfyc: MockForwardYc[]
  zfyx: MockForwardYx[]
  zfdd: MockForwardDd[]
  zfyk: MockForwardYk[]
}

export interface MockRtdbPointState {
  baseRaw: number
  val: number
  oldVal: number
  setflag: number
  changeflag: number
  locked: boolean
  jitterPct: number
}

export interface MockMonitorSubItem {
  装置号: number
  点号: number
  类型: number // 0=YC, 1=YX
}

export interface MockHisCfg {
  used: number
  duration: number
  path: string
  lastRecordTime: number
}

export interface MockDemoTableRow {
  id: string
  username: string
  roles: string
  phone: string
  email: string
  status: boolean
  createTime: string
}

export interface PvMockDb {
  chanTypes: MockChanType[]
  protocols: MockProtocol[]
  channels: MockChannel[]
  devices: MockDevice[]
  pointTables: MockPointTable[]
  pointDetails: Record<number, MockPointDetails>
  forwardConfigs: Record<number, MockForwardConfig>
  rtdbPoints: Record<string, Record<string, MockRtdbPointState>>
  channelStats: Record<number, { state: number; rxCnt: number; txCnt: number; lastRd: number; lastWt: number }>
  monitorSubscribe: MockMonitorSubItem[]
  hisCfg: MockHisCfg
  demoTable: MockDemoTableRow[]
}

// ==================== 初始光伏点表构造器 ====================

function buildPointDetails(): Record<number, MockPointDetails> {
  return {
    // 点表1: 35kV 高压开关站进线及母线保护测控点表
    1: {
      ycList: [
        { 遥测点: 0, 遥测名称: "35kV母线A相电压Ua", 遥测系数: 0.01, 遥测单位: "kV" },
        { 遥测点: 1, 遥测名称: "35kV母线B相电压Ub", 遥测系数: 0.01, 遥测单位: "kV" },
        { 遥测点: 2, 遥测名称: "35kV母线C相电压Uc", 遥测系数: 0.01, 遥测单位: "kV" },
        { 遥测点: 3, 遥测名称: "35kV线电压Uab", 遥测系数: 0.01, 遥测单位: "kV" },
        { 遥测点: 4, 遥测名称: "35kV线电压Ubc", 遥测系数: 0.01, 遥测单位: "kV" },
        { 遥测点: 5, 遥测名称: "35kV线电压Uca", 遥测系数: 0.01, 遥测单位: "kV" },
        { 遥测点: 6, 遥测名称: "35kV A相电流Ia", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 7, 遥测名称: "35kV B相电流Ib", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 8, 遥测名称: "35kV C相电流Ic", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 9, 遥测名称: "并网总有功功率P", 遥测系数: 0.01, 遥测单位: "MW" },
        { 遥测点: 10, 遥测名称: "并网总无功功率Q", 遥测系数: 0.01, 遥测单位: "Mvar" },
        { 遥测点: 11, 遥测名称: "视在功率S", 遥测系数: 0.01, 遥测单位: "MVA" },
        { 遥测点: 12, 遥测名称: "功率因数cosφ", 遥测系数: 0.001, 遥测单位: "-" },
        { 遥测点: 13, 遥测名称: "电网频率f", 遥测系数: 0.01, 遥测单位: "Hz" },
        { 遥测点: 14, 遥测名称: "零序电压3U0", 遥测系数: 0.01, 遥测单位: "kV" },
        { 遥测点: 15, 遥测名称: "零序电流3I0", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 16, 遥测名称: "开关柜母排温度", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 17, 遥测名称: "高压室环境湿度", 遥测系数: 0.1, 遥测单位: "%RH" }
      ],
      yxList: [
        { 遥信点: 0, 遥信名称: "35kV进线断路器合位" },
        { 遥信点: 1, 遥信名称: "35kV进线隔离开关合位" },
        { 遥信点: 2, 遥信名称: "35kV进线接地刀闸合位" },
        { 遥信点: 3, 遥信名称: "断路器弹簧已储能" },
        { 遥信点: 4, 遥信名称: "SF6气压低闭锁告警" },
        { 遥信点: 5, 遥信名称: "差动保护动作" },
        { 遥信点: 6, 遥信名称: "过流I段保护动作" },
        { 遥信点: 7, 遥信名称: "过流II段保护动作" },
        { 遥信点: 8, 遥信名称: "零序过流告警" },
        { 遥信点: 9, 遥信名称: "母线PT断线告警" },
        { 遥信点: 10, 遥信名称: "CT二次断线告警" },
        { 遥信点: 11, 遥信名称: "控制回路断线" },
        { 遥信点: 12, 遥信名称: "远方控制允许状态" },
        { 遥信点: 13, 遥信名称: "保护装置通讯正常" },
        { 遥信点: 14, 遥信名称: "直流屏馈线异常" },
        { 遥信点: 15, 遥信名称: "防孤岛保护动作" }
      ],
      ydList: [
        { 电度点: 0, 电度名称: "35kV反向有功上网总电量", 电度系数: 0.1, 电度单位: "kWh" },
        { 电度点: 1, 电度名称: "35kV正向有功下网总电量", 电度系数: 0.1, 电度单位: "kWh" },
        { 电度点: 2, 电度名称: "35kV正向无功总电量", 电度系数: 0.1, 电度单位: "kvarh" },
        { 电度点: 3, 电度名称: "35kV反向无功总电量", 电度系数: 0.1, 电度单位: "kvarh" },
        { 电度点: 4, 电度名称: "峰时上网有功电量", 电度系数: 0.1, 电度单位: "kWh" },
        { 电度点: 5, 电度名称: "平时上网有功电量", 电度系数: 0.1, 电度单位: "kWh" }
      ],
      ykList: [
        { 遥控点: 0, 遥控名称: "35kV进线断路器分合闸" },
        { 遥控点: 1, 遥控名称: "防孤岛保护软压板投退" },
        { 遥控点: 2, 遥控名称: "备自投软压板投退" },
        { 遥控点: 3, 遥控名称: "保护信号远方复归" },
        { 遥控点: 4, 遥控名称: "远方定值区切换" },
        { 遥控点: 5, 遥控名称: "母线PT并列压板" }
      ]
    },

    // 点表2: 光伏箱式变压器(35kV/0.8kV)智能测控点表
    2: {
      ycList: [
        { 遥测点: 0, 遥测名称: "箱变高压侧线电压Uab", 遥测系数: 0.01, 遥测单位: "kV" },
        { 遥测点: 1, 遥测名称: "箱变高压侧线电压Ubc", 遥测系数: 0.01, 遥测单位: "kV" },
        { 遥测点: 2, 遥测名称: "箱变高压侧线电压Uca", 遥测系数: 0.01, 遥测单位: "kV" },
        { 遥测点: 3, 遥测名称: "箱变高压侧A相电流Ia", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 4, 遥测名称: "箱变高压侧B相电流Ib", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 5, 遥测名称: "箱变高压侧C相电流Ic", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 6, 遥测名称: "低压绕组1有功功率", 遥测系数: 0.1, 遥测单位: "kW" },
        { 遥测点: 7, 遥测名称: "低压绕组2有功功率", 遥测系数: 0.1, 遥测单位: "kW" },
        { 遥测点: 8, 遥测名称: "箱变总无功功率", 遥测系数: 0.1, 遥测单位: "kvar" },
        { 遥测点: 9, 遥测名称: "箱变功率因数", 遥测系数: 0.001, 遥测单位: "-" },
        { 遥测点: 10, 遥测名称: "低压侧A相绕组温度", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 11, 遥测名称: "低压侧B相绕组温度", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 12, 遥测名称: "低压侧C相绕组温度", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 13, 遥测名称: "变压器顶层油温", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 14, 遥测名称: "箱变柜内环境温度", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 15, 遥测名称: "箱变柜内湿度", 遥测系数: 0.1, 遥测单位: "%RH" }
      ],
      yxList: [
        { 遥信点: 0, 遥信名称: "高压侧负荷开关合位" },
        { 遥信点: 1, 遥信名称: "高压限流熔断器熔断" },
        { 遥信点: 2, 遥信名称: "低压分支断路器1合位" },
        { 遥信点: 3, 遥信名称: "低压分支断路器2合位" },
        { 遥信点: 4, 遥信名称: "变压器轻瓦斯告警" },
        { 遥信点: 5, 遥信名称: "变压器重瓦斯跳闸" },
        { 遥信点: 6, 遥信名称: "油温过高告警" },
        { 遥信点: 7, 遥信名称: "油温超温跳闸" },
        { 遥信点: 8, 遥信名称: "油位异常告警" },
        { 遥信点: 9, 遥信名称: "压力释放阀动作" },
        { 遥信点: 10, 遥信名称: "箱变高低压室门打开" },
        { 遥信点: 11, 遥信名称: "箱变烟雾报警" },
        { 遥信点: 12, 遥信名称: "冷却风机运行状态" },
        { 遥信点: 13, 遥信名称: "加热除湿器运行状态" }
      ],
      ydList: [
        { 电度点: 0, 电度名称: "箱变高压侧反向有功电量", 电度系数: 0.1, 电度单位: "kWh" },
        { 电度点: 1, 电度名称: "箱变高压侧正向有功电量", 电度系数: 0.1, 电度单位: "kWh" },
        { 电度点: 2, 电度名称: "低压绕组1累计发电量", 电度系数: 0.1, 电度单位: "kWh" },
        { 电度点: 3, 电度名称: "低压绕组2累计发电量", 电度系数: 0.1, 电度单位: "kWh" }
      ],
      ykList: [
        { 遥控点: 0, 遥控名称: "箱变高压负荷开关分合" },
        { 遥控点: 1, 遥控名称: "低压断路器1分合" },
        { 遥控点: 2, 遥控名称: "低压断路器2分合" },
        { 遥控点: 3, 遥控名称: "散热风机强启/停止" }
      ]
    },

    // 点表3: 组串式光伏逆变器标准点表 (1500V / 320kW)
    3: {
      ycList: [
        { 遥测点: 0, 遥测名称: "直流输入总电压", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 1, 遥测名称: "直流输入总电流", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 2, 遥测名称: "直流输入总功率", 遥测系数: 0.1, 遥测单位: "kW" },
        { 遥测点: 3, 遥测名称: "MPPT1组串电压", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 4, 遥测名称: "MPPT2组串电压", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 5, 遥测名称: "MPPT3组串电压", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 6, 遥测名称: "PV1支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 7, 遥测名称: "PV2支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 8, 遥测名称: "PV3支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 9, 遥测名称: "PV4支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 10, 遥测名称: "电网AB线电压Uab", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 11, 遥测名称: "电网BC线电压Ubc", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 12, 遥测名称: "电网CA线电压Uca", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 13, 遥测名称: "A相并网电流Ia", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 14, 遥测名称: "B相并网电流Ib", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 15, 遥测名称: "C相并网电流Ic", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 16, 遥测名称: "交流有功功率P", 遥测系数: 0.1, 遥测单位: "kW" },
        { 遥测点: 17, 遥测名称: "交流无功功率Q", 遥测系数: 0.1, 遥测单位: "kvar" },
        { 遥测点: 18, 遥测名称: "输出功率因数", 遥测系数: 0.001, 遥测单位: "-" },
        { 遥测点: 19, 遥测名称: "电网频率", 遥测系数: 0.01, 遥测单位: "Hz" },
        { 遥测点: 20, 遥测名称: "逆变器转换效率", 遥测系数: 0.01, 遥测单位: "%" },
        { 遥测点: 21, 遥测名称: "IGBT模块温度", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 22, 遥测名称: "PV对地绝缘阻抗", 遥测系数: 0.01, 遥测单位: "MΩ" },
        { 遥测点: 23, 遥测名称: "当日发电量", 遥测系数: 0.1, 遥测单位: "kWh" }
      ],
      yxList: [
        { 遥信点: 0, 遥信名称: "逆变器并网运行" },
        { 遥信点: 1, 遥信名称: "逆变器待机状态" },
        { 遥信点: 2, 遥信名称: "直流过压告警" },
        { 遥信点: 3, 遥信名称: "直流欠压告警" },
        { 遥信点: 4, 遥信名称: "PV组串反接告警" },
        { 遥信点: 5, 遥信名称: "组串支路掉线告警" },
        { 遥信点: 6, 遥信名称: "电网过压保护" },
        { 遥信点: 7, 遥信名称: "电网欠压保护" },
        { 遥信点: 8, 遥信名称: "电网频率异常" },
        { 遥信点: 9, 遥信名称: "孤岛效应保护" },
        { 遥信点: 10, 遥信名称: "IGBT过温告警" },
        { 遥信点: 11, 遥信名称: "绝缘阻抗低故障" },
        { 遥信点: 12, 遥信名称: "直流防雷器失效" },
        { 遥信点: 13, 遥信名称: "PID抑制功能运行" }
      ],
      ydList: [
        { 电度点: 0, 电度名称: "累计总发电量", 电度系数: 1, 电度单位: "kWh" },
        { 电度点: 1, 电度名称: "当月发电量", 电度系数: 0.1, 电度单位: "kWh" },
        { 电度点: 2, 电度名称: "当年发电量", 电度系数: 1, 电度单位: "kWh" },
        { 电度点: 3, 电度名称: "累计并网运行小时", 电度系数: 0.1, 电度单位: "h" }
      ],
      ykList: [
        { 遥控点: 0, 遥控名称: "逆变器远方开机/关机" },
        { 遥控点: 1, 遥控名称: "有功功率限额百分比设定" },
        { 遥控点: 2, 遥控名称: "功率因数遥调" },
        { 遥控点: 3, 遥控名称: "夜间SVG功能投退" },
        { 遥控点: 4, 遥控名称: "逆变器故障复位" }
      ]
    },

    // 点表4: 集中式高压光伏逆变器点表 (3.125MW)
    4: {
      ycList: [
        { 遥测点: 0, 遥测名称: "直流母线电压Udc", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 1, 遥测名称: "直流输入总电流Idc", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 2, 遥测名称: "直流侧输入功率Pdc", 遥测系数: 0.1, 遥测单位: "kW" },
        { 遥测点: 3, 遥测名称: "交流输出线电压Uab", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 4, 遥测名称: "交流输出线电压Ubc", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 5, 遥测名称: "交流输出线电压Uca", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 6, 遥测名称: "交流A相电流Ia", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 7, 遥测名称: "交流B相电流Ib", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 8, 遥测名称: "交流C相电流Ic", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 9, 遥测名称: "交流有功功率P", 遥测系数: 0.1, 遥测单位: "kW" },
        { 遥测点: 10, 遥测名称: "交流无功功率Q", 遥测系数: 0.1, 遥测单位: "kvar" },
        { 遥测点: 11, 遥测名称: "视在功率S", 遥测系数: 0.1, 遥测单位: "kVA" },
        { 遥测点: 12, 遥测名称: "功率因数cosφ", 遥测系数: 0.001, 遥测单位: "-" },
        { 遥测点: 13, 遥测名称: "电网频率f", 遥测系数: 0.01, 遥测单位: "Hz" },
        { 遥测点: 14, 遥测名称: "整机转换效率", 遥测系数: 0.01, 遥测单位: "%" },
        { 遥测点: 15, 遥测名称: "A相IGBT散热器温度", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 16, 遥测名称: "B相IGBT散热器温度", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 17, 遥测名称: "C相IGBT散热器温度", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 18, 遥测名称: "LCL滤波电抗器温度", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 19, 遥测名称: "当日累计发电量", 遥测系数: 1, 遥测单位: "kWh" }
      ],
      yxList: [
        { 遥信点: 0, 遥信名称: "集中逆变器并网运行" },
        { 遥信点: 1, 遥信名称: "直流侧主断路器合位" },
        { 遥信点: 2, 遥信名称: "交流侧主断路器合位" },
        { 遥信点: 3, 遥信名称: "柜门急停按钮未触发" },
        { 遥信点: 4, 遥信名称: "直流防雷器状态正常" },
        { 遥信点: 5, 遥信名称: "交流防雷器状态正常" },
        { 遥信点: 6, 遥信名称: "直流过压保护动作" },
        { 遥信点: 7, 遥信名称: "直流极性反接故障" },
        { 遥信点: 8, 遥信名称: "电网异常脱网保护" },
        { 遥信点: 9, 遥信名称: "高温过载降额运行" },
        { 遥信点: 10, 遥信名称: "IGBT驱动板故障" },
        { 遥信点: 11, 遥信名称: "功率模块过温告警" },
        { 遥信点: 12, 遥信名称: "智能风冷系统运行" },
        { 遥信点: 13, 遥信名称: "直流接地故障报警" },
        { 遥信点: 14, 遥信名称: "绝缘在线监测正常" },
        { 遥信点: 15, 遥信名称: "低电压穿越(LVRT)激活" }
      ],
      ydList: [
        { 电度点: 0, 电度名称: "累计总发电量", 电度系数: 1, 电度单位: "kWh" },
        { 电度点: 1, 电度名称: "当月发电量", 电度系数: 1, 电度单位: "kWh" },
        { 电度点: 2, 电度名称: "当年发电量", 电度系数: 1, 电度单位: "kWh" },
        { 电度点: 3, 电度名称: "累计并网时长", 电度系数: 0.1, 电度单位: "h" }
      ],
      ykList: [
        { 遥控点: 0, 遥控名称: "逆变器并网启动/停机" },
        { 遥控点: 1, 遥控名称: "直流主断路器分合" },
        { 遥控点: 2, 遥控名称: "交流主断路器分合" },
        { 遥控点: 3, 遥控名称: "AGC有功功率目标调节" },
        { 遥控点: 4, 遥控名称: "AVC无功功率目标调节" },
        { 遥控点: 5, 遥控名称: "集中逆变器故障复位" }
      ]
    },

    // 点表5: 0.4kV低压并网柜及储能PCS点表
    5: {
      ycList: [
        { 遥测点: 0, 遥测名称: "0.4kV母线A相电压Ua", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 1, 遥测名称: "0.4kV母线B相电压Ub", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 2, 遥测名称: "0.4kV母线C相电压Uc", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 3, 遥测名称: "低压并网A相电流Ia", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 4, 遥测名称: "低压并网B相电流Ib", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 5, 遥测名称: "低压并网C相电流Ic", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 6, 遥测名称: "低压侧净并网有功功率", 遥测系数: 0.1, 遥测单位: "kW" },
        { 遥测点: 7, 遥测名称: "低压侧无功功率", 遥测系数: 0.1, 遥测单位: "kvar" },
        { 遥测点: 8, 遥测名称: "低压侧功率因数", 遥测系数: 0.001, 遥测单位: "-" },
        { 遥测点: 9, 遥测名称: "低压母线频率", 遥测系数: 0.01, 遥测单位: "Hz" },
        { 遥测点: 10, 遥测名称: "储能电池簇总电压", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 11, 遥测名称: "储能PCS充放电电流", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 12, 遥测名称: "储能电池系统SOC", 遥测系数: 0.1, 遥测单位: "%" },
        { 遥测点: 13, 遥测名称: "储能电池系统SOH", 遥测系数: 0.1, 遥测单位: "%" },
        { 遥测点: 14, 遥测名称: "最高单体电芯温度", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 15, 遥测名称: "最高单体电芯电压", 遥测系数: 0.001, 遥测单位: "V" },
        { 遥测点: 16, 遥测名称: "防逆流功率调节裕度", 遥测系数: 0.1, 遥测单位: "kW" },
        { 遥测点: 17, 遥测名称: "电流总谐波畸变率THD", 遥测系数: 0.01, 遥测单位: "%" }
      ],
      yxList: [
        { 遥信点: 0, 遥信名称: "0.4kV并网主断路器合位" },
        { 遥信点: 1, 遥信名称: "防逆流保护装置未动作" },
        { 遥信点: 2, 遥信名称: "低压SVG/电容补偿投入" },
        { 遥信点: 3, 遥信名称: "储能PCS充电运行" },
        { 遥信点: 4, 遥信名称: "储能PCS放电运行" },
        { 遥信点: 5, 遥信名称: "储能PCS待机状态" },
        { 遥信点: 6, 遥信名称: "电池管理系统BMS通讯正常" },
        { 遥信点: 7, 遥信名称: "电池簇过压告警" },
        { 遥信点: 8, 遥信名称: "电池簇欠压告警" },
        { 遥信点: 9, 遥信名称: "电芯超温告警" },
        { 遥信点: 10, 遥信名称: "储能舱气体消防正常" },
        { 遥信点: 11, 遥信名称: "涌流抑制器投入" }
      ],
      ydList: [
        { 电度点: 0, 电度名称: "低压光伏累计上网电量", 电度系数: 0.1, 电度单位: "kWh" },
        { 电度点: 1, 电度名称: "低压网侧累计购电量", 电度系数: 0.1, 电度单位: "kWh" },
        { 电度点: 2, 电度名称: "储能累计充电电量", 电度系数: 0.1, 电度单位: "kWh" },
        { 电度点: 3, 电度名称: "储能累计放电电量", 电度系数: 0.1, 电度单位: "kWh" }
      ],
      ykList: [
        { 遥控点: 0, 遥控名称: "0.4kV并网断路器分合" },
        { 遥控点: 1, 遥控名称: "PCS充放电工作模式切换" },
        { 遥控点: 2, 遥控名称: "防逆流闭锁投退" },
        { 遥控点: 3, 遥控名称: "PCS有功功率设定" }
      ]
    },

    // 点表6: 智能直流汇流箱(16路)点表
    6: {
      ycList: [
        { 遥测点: 0, 遥测名称: "汇流箱母线电压", 遥测系数: 0.1, 遥测单位: "V" },
        { 遥测点: 1, 遥测名称: "汇流箱总输出电流", 遥测系数: 0.1, 遥测单位: "A" },
        { 遥测点: 2, 遥测名称: "汇流箱总直流功率", 遥测系数: 0.1, 遥测单位: "kW" },
        { 遥测点: 3, 遥测名称: "汇流箱箱内温度", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 4, 遥测名称: "第01路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 5, 遥测名称: "第02路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 6, 遥测名称: "第03路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 7, 遥测名称: "第04路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 8, 遥测名称: "第05路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 9, 遥测名称: "第06路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 10, 遥测名称: "第07路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 11, 遥测名称: "第08路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 12, 遥测名称: "第09路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 13, 遥测名称: "第10路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 14, 遥测名称: "第11路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 15, 遥测名称: "第12路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 16, 遥测名称: "第13路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 17, 遥测名称: "第14路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 18, 遥测名称: "第15路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" },
        { 遥测点: 19, 遥测名称: "第16路光伏支路电流", 遥测系数: 0.01, 遥测单位: "A" }
      ],
      yxList: [
        { 遥信点: 0, 遥信名称: "直流总断路器合位" },
        { 遥信点: 1, 遥信名称: "直流防雷器SPD正常" },
        { 遥信点: 2, 遥信名称: "1~4路熔断器异常" },
        { 遥信点: 3, 遥信名称: "5~8路熔断器异常" },
        { 遥信点: 4, 遥信名称: "9~12路熔断器异常" },
        { 遥信点: 5, 遥信名称: "13~16路熔断器异常" },
        { 遥信点: 6, 遥信名称: "支路电流离散率告警" },
        { 遥信点: 7, 遥信名称: "箱门打开告警" },
        { 遥信点: 8, 遥信名称: "汇流箱过温告警" },
        { 遥信点: 9, 遥信名称: "通讯模块在线" }
      ],
      ydList: [
        { 电度点: 0, 电度名称: "汇流箱当日直流电量", 电度系数: 0.1, 电度单位: "kWh" },
        { 电度点: 1, 电度名称: "汇流箱累计直流电量", 电度系数: 1, 电度单位: "kWh" }
      ],
      ykList: [
        { 遥控点: 0, 遥控名称: "汇流箱直流脱扣分闸" },
        { 遥控点: 1, 遥控名称: "支路告警状态复归" }
      ]
    },

    // 点表7: 光伏环境气象监测站 & 关口计量点表
    7: {
      ycList: [
        { 遥测点: 0, 遥测名称: "水平面总辐射强度GHI", 遥测系数: 0.1, 遥测单位: "W/m²" },
        { 遥测点: 1, 遥测名称: "光伏阵列斜面辐射POA", 遥测系数: 0.1, 遥测单位: "W/m²" },
        { 遥测点: 2, 遥测名称: "散射辐射强度DHI", 遥测系数: 0.1, 遥测单位: "W/m²" },
        { 遥测点: 3, 遥测名称: "光伏组件背板温度1", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 4, 遥测名称: "光伏组件背板温度2", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 5, 遥测名称: "站区环境温度", 遥测系数: 0.1, 遥测单位: "℃" },
        { 遥测点: 6, 遥测名称: "站区相对湿度", 遥测系数: 0.1, 遥测单位: "%RH" },
        { 遥测点: 7, 遥测名称: "站区瞬时风速", 遥测系数: 0.1, 遥测单位: "m/s" },
        { 遥测点: 8, 遥测名称: "站区瞬时风向", 遥测系数: 1, 遥测单位: "°" },
        { 遥测点: 9, 遥测名称: "大气压力", 遥测系数: 0.1, 遥测单位: "hPa" },
        { 遥测点: 10, 遥测名称: "日累计倾斜面辐射量", 遥测系数: 0.01, 遥测单位: "MJ/m²" },
        { 遥测点: 11, 遥测名称: "关口表实时总有功功率", 遥测系数: 0.01, 遥测单位: "MW" },
        { 遥测点: 12, 遥测名称: "关口表功率因数", 遥测系数: 0.001, 遥测单位: "-" },
        { 遥测点: 13, 遥测名称: "关口A相母线电压", 遥测系数: 0.01, 遥测单位: "kV" }
      ],
      yxList: [
        { 遥信点: 0, 遥信名称: "气象站采集器在线" },
        { 遥信点: 1, 遥信名称: "总辐射表加热除霜投入" },
        { 遥信点: 2, 遥信名称: "当前无降水状态" },
        { 遥信点: 3, 遥信名称: "关口主表通讯正常" },
        { 遥信点: 4, 遥信名称: "关口表失压告警" },
        { 遥信点: 5, 遥信名称: "关口表电压逆相序告警" },
        { 遥信点: 6, 遥信名称: "最大需量越限告警" },
        { 遥信点: 7, 遥信名称: "北斗/GPS校时同步正常" }
      ],
      ydList: [
        { 电度点: 0, 电度名称: "关口正向有功总电量(上网)", 电度系数: 0.1, 电度单位: "kWh" },
        { 电度点: 1, 电度名称: "关口反向有功总电量(下网)", 电度系数: 0.1, 电度单位: "kWh" },
        { 电度点: 2, 电度名称: "关口峰段上网电量", 电度系数: 0.1, 电度单位: "kWh" },
        { 电度点: 3, 电度名称: "关口平段上网电量", 电度系数: 0.1, 电度单位: "kWh" }
      ],
      ykList: [
        { 遥控点: 0, 遥控名称: "关口表冻结命令触发" },
        { 遥控点: 1, 遥控名称: "气象站日累计辐射清零" }
      ]
    }
  }
}

// 计算物理合理的光伏测点初始原始值
function calcInitialRawValue(
  device: MockDevice,
  type: "yc" | "yx" | "dd",
  pointNo: number,
  pointDetails: Record<number, MockPointDetails>
): { baseRaw: number; jitterPct: number } {
  const tableId = device.点表号
  const details = tableId ? pointDetails[tableId] : undefined
  const offsetSeed = (device.装置序号 % 5) * 0.015 // 同一类设备略微区分数值

  if (type === "yx") {
    // 大多数合位/正常类状态为1，告警/故障类状态为0
    const yxName = details?.yxList[pointNo]?.遥信名称 || ""
    const isFaultOrAlarm =
      yxName.includes("告警") ||
      yxName.includes("故障") ||
      yxName.includes("动作") ||
      yxName.includes("断线") ||
      yxName.includes("异常") ||
      yxName.includes("熔断") ||
      yxName.includes("失效") ||
      yxName.includes("跳闸") ||
      yxName.includes("打开") ||
      yxName.includes("报警") ||
      yxName.includes("降额") ||
      yxName.includes("激活") ||
      yxName.includes("接地刀闸") ||
      yxName.includes("待机") ||
      yxName.includes("充电") ||
      yxName.includes("除霜")
    return { baseRaw: isFaultOrAlarm ? 0 : 1, jitterPct: 0 }
  }

  if (type === "dd") {
    const yd = details?.ydList[pointNo]
    const factor = yd?.电度系数 || 1
    let physical = 125400 + device.装置序号 * 8420 + pointNo * 1350
    if (tableId === 1 || tableId === 7) physical = 3856420 + pointNo * 645200
    else if (tableId === 4) physical = 1842600 + device.装置序号 * 52000 + pointNo * 112000
    else if (tableId === 3) physical = 248600 + device.装置序号 * 14500 + pointNo * 31000
    if (yd?.电度名称.includes("小时") || yd?.电度名称.includes("时长")) {
      physical = 3684.5 + device.装置序号 * 12
    }
    return { baseRaw: Math.round(physical / factor), jitterPct: 0.0005 }
  }

  // YC 遥测点依据不同点表给出贴合光伏现场的物理值，并按系数换算成 rawValue
  const yc = details?.ycList[pointNo]
  const factor = yc?.遥测系数 || 1
  const name = yc?.遥测名称 || ""
  let physical = 100

  if (tableId === 1) {
    // 35kV高压开关站
    const map: Record<number, number> = {
      0: 20.38,
      1: 20.41,
      2: 20.36,
      3: 35.31,
      4: 35.28,
      5: 35.34,
      6: 412.6,
      7: 410.8,
      8: 414.2,
      9: 24.85,
      10: 1.42,
      11: 24.89,
      12: 0.998,
      13: 50.01,
      14: 0.12,
      15: 0.35,
      16: 41.6,
      17: 38.5
    }
    physical = (map[pointNo] ?? 50) * (device.装置序号 === 2 ? 0.52 : 1)
    if (pointNo <= 5 || pointNo === 12 || pointNo === 13) physical = map[pointNo] ?? 50
  } else if (tableId === 2) {
    // 35kV/0.8kV箱变
    const map: Record<number, number> = {
      0: 35.26,
      1: 35.29,
      2: 35.24,
      3: 48.2,
      4: 48.0,
      5: 48.5,
      6: 1465.4,
      7: 1452.8,
      8: 84.2,
      9: 0.997,
      10: 58.4,
      11: 59.1,
      12: 57.9,
      13: 52.6,
      14: 33.8,
      15: 42.1
    }
    physical = (map[pointNo] ?? 50) * (1 + offsetSeed)
  } else if (tableId === 3) {
    // 1500V / 320kW 组串逆变器
    const map: Record<number, number> = {
      0: 1186.4,
      1: 241.8,
      2: 286.9,
      3: 1188.2,
      4: 1185.6,
      5: 1186.9,
      6: 16.24,
      7: 16.18,
      8: 16.31,
      9: 16.12,
      10: 801.4,
      11: 802.1,
      12: 800.8,
      13: 202.4,
      14: 201.9,
      15: 202.8,
      16: 281.6,
      17: 6.4,
      18: 0.999,
      19: 50.0,
      20: 98.72,
      21: 54.3,
      22: 18.6,
      23: 1384.5
    }
    physical = (map[pointNo] ?? 50) * (1 - offsetSeed * 0.5)
    if (pointNo === 19 || pointNo === 20 || pointNo === 18) physical = map[pointNo] ?? 50
  } else if (tableId === 4) {
    // 3.125MW 集中式高压逆变器
    const map: Record<number, number> = {
      0: 1165.0,
      1: 2425.4,
      2: 2825.6,
      3: 552.4,
      4: 551.8,
      5: 552.9,
      6: 2895.2,
      7: 2891.0,
      8: 2898.6,
      9: 2784.5,
      10: 62.4,
      11: 2785.2,
      12: 0.999,
      13: 50.01,
      14: 98.84,
      15: 56.8,
      16: 57.2,
      17: 56.5,
      18: 64.1,
      19: 14280
    }
    physical = (map[pointNo] ?? 100) * (1 + offsetSeed)
  } else if (tableId === 5) {
    // 0.4kV低压并网柜 & 储能PCS
    const map: Record<number, number> = {
      0: 231.4,
      1: 230.9,
      2: 231.8,
      3: 342.6,
      4: 341.2,
      5: 343.8,
      6: 236.5,
      7: 8.4,
      8: 0.996,
      9: 50.0,
      10: 768.5,
      11: -128.4,
      12: 74.6,
      13: 97.8,
      14: 31.4,
      15: 3.342,
      16: 163.5,
      17: 1.84
    }
    physical = map[pointNo] ?? 50
  } else if (tableId === 6) {
    // 16路直流汇流箱
    const map: Record<number, number> = {
      0: 1184.2,
      1: 189.6,
      2: 224.5,
      3: 43.2
    }
    if (pointNo <= 3) physical = (map[pointNo] ?? 100) * (1 + offsetSeed)
    else physical = 11.6 + ((pointNo * 7 + device.装置序号) % 10) * 0.09
  } else if (tableId === 7) {
    // 气象站 & 关口表
    const map: Record<number, number> = {
      0: 812.4,
      1: 896.8,
      2: 148.5,
      3: 48.6,
      4: 49.1,
      5: 27.4,
      6: 36.8,
      7: 3.4,
      8: 165,
      9: 1012.6,
      10: 18.42,
      11: 24.68,
      12: 0.998,
      13: 20.39
    }
    physical = map[pointNo] ?? 50
  } else if (name.includes("电压")) {
    physical = 380
  }

  const jitter = name.includes("功率因数") || name.includes("频率") || name.includes("效率") ? 0.002 : 0.015
  return {
    baseRaw: Math.round(physical / factor),
    jitterPct: jitter
  }
}

export function createDefaultPvMockDb(): PvMockDb {
  const chanTypes: MockChanType[] = [
    { 通道类型号: 1, 通道类型名: "TCP_CLIENT", 通道类型库文件: "libchan_tcp_client.so" },
    { 通道类型号: 2, 通道类型名: "TCP_SERVER", 通道类型库文件: "libchan_tcp_server.so" },
    { 通道类型号: 3, 通道类型名: "UDP_CLIENT", 通道类型库文件: "libchan_udp_client.so" },
    { 通道类型号: 4, 通道类型名: "ttyS_RS485", 通道类型库文件: "libchan_tty_rs485.so" },
    { 通道类型号: 5, 通道类型名: "ttyUSB_RS232", 通道类型库文件: "libchan_tty_rs232.so" }
  ]

  const protocols: MockProtocol[] = [
    {
      规约号: 1,
      规约名: "IEC 60870-5-104 主站采集",
      规约库文件: "libproto_104_master.so",
      自定义参数: "t1=15,t2=10,t3=20,k=12,w=8"
    },
    {
      规约号: 2,
      规约名: "IEC 60870-5-103 综保规约",
      规约库文件: "libproto_103_eth.so",
      自定义参数: "asdu=2,cot=1,gi=300"
    },
    {
      规约号: 3,
      规约名: "Modbus-TCP 光伏逆变器",
      规约库文件: "libproto_modbus_tcp.so",
      自定义参数: "timeout=1500,max_reg=120"
    },
    {
      规约号: 4,
      规约名: "Modbus-RTU 直流汇流箱",
      规约库文件: "libproto_modbus_rtu.so",
      自定义参数: "frame_gap=50,crc=little"
    },
    {
      规约号: 5,
      规约名: "IEC 60870-5-104 调度转发",
      规约库文件: "libproto_104_slave.so",
      自定义参数: "port=2404,cot=2,k=12,w=8"
    },
    {
      规约号: 6,
      规约名: "DL/T 645-2007 智能电表",
      规约库文件: "libproto_dlt645.so",
      自定义参数: "retry=3,wakeup=FEFE"
    },
    {
      规约号: 7,
      规约名: "IEC 61850 MMS 高压站控",
      规约库文件: "libproto_iec61850.so",
      自定义参数: "ied=PV35KV,report=BRCB"
    }
  ]

  const channels: MockChannel[] = [
    {
      通道号: 1,
      通道名称: "35kV高压开关站综保以太网",
      是否使用: 1,
      波特率: 9600,
      数据位: 8,
      校验位: 0,
      停止位: 1,
      通道地址: "192.168.10.11:1030",
      通道类型号: 1,
      线程组号: 1
    },
    {
      通道号: 2,
      通道名称: "光伏箱变测控环网A",
      是否使用: 1,
      波特率: 9600,
      数据位: 8,
      校验位: 0,
      停止位: 1,
      通道地址: "192.168.10.21:502",
      通道类型号: 1,
      线程组号: 1
    },
    {
      通道号: 3,
      通道名称: "1区组串逆变器采集通道",
      是否使用: 1,
      波特率: 9600,
      数据位: 8,
      校验位: 0,
      停止位: 1,
      通道地址: "192.168.10.31:502",
      通道类型号: 1,
      线程组号: 2
    },
    {
      通道号: 4,
      通道名称: "2区组串逆变器采集通道",
      是否使用: 1,
      波特率: 9600,
      数据位: 8,
      校验位: 0,
      停止位: 1,
      通道地址: "192.168.10.32:502",
      通道类型号: 1,
      线程组号: 2
    },
    {
      通道号: 5,
      通道名称: "集中式高压逆变器104通道",
      是否使用: 1,
      波特率: 9600,
      数据位: 8,
      校验位: 0,
      停止位: 1,
      通道地址: "192.168.10.41:2404",
      通道类型号: 1,
      线程组号: 2
    },
    {
      通道号: 6,
      通道名称: "0.4kV低压并网与储能PCS",
      是否使用: 1,
      波特率: 9600,
      数据位: 8,
      校验位: 0,
      停止位: 1,
      通道地址: "192.168.10.51:502",
      通道类型号: 1,
      线程组号: 3
    },
    {
      通道号: 7,
      通道名称: "1区汇流箱RS485总线",
      是否使用: 1,
      波特率: 9600,
      数据位: 8,
      校验位: 0,
      停止位: 1,
      通道地址: "/dev/ttyS1",
      通道类型号: 4,
      线程组号: 3
    },
    {
      通道号: 8,
      通道名称: "气象站与关口表RS485通道",
      是否使用: 1,
      波特率: 9600,
      数据位: 8,
      校验位: 2,
      停止位: 1,
      通道地址: "/dev/ttyS2",
      通道类型号: 4,
      线程组号: 3
    },
    {
      通道号: 9,
      通道名称: "省调IEC104远动主通道",
      是否使用: 1,
      波特率: 9600,
      数据位: 8,
      校验位: 0,
      停止位: 1,
      通道地址: "0.0.0.0:2404:s",
      通道类型号: 2,
      线程组号: 4
    },
    {
      通道号: 10,
      通道名称: "AGC/AVC功率控制转发通道",
      是否使用: 1,
      波特率: 9600,
      数据位: 8,
      校验位: 0,
      停止位: 1,
      通道地址: "0.0.0.0:2405:s",
      通道类型号: 2,
      线程组号: 4
    },
    {
      通道号: 11,
      通道名称: "3区预留扩展逆变器通道",
      是否使用: 0,
      波特率: 9600,
      数据位: 8,
      校验位: 0,
      停止位: 1,
      通道地址: "192.168.10.99:502",
      通道类型号: 1,
      线程组号: 2
    }
  ]

  const pointTables: MockPointTable[] = [
    { 点表号: 1, 点表名称: "35kV高压开关站进线及母线保护点表" },
    { 点表号: 2, 点表名称: "35kV/0.8kV光伏箱式变压器智能测控点表" },
    { 点表号: 3, 点表名称: "组串式光伏逆变器标准点表(1500V/320kW)" },
    { 点表号: 4, 点表名称: "集中式高压光伏逆变器点表(3.125MW)" },
    { 点表号: 5, 点表名称: "0.4kV低压并网柜及储能PCS点表" },
    { 点表号: 6, 点表名称: "智能直流汇流箱(16路)点表" },
    { 点表号: 7, 点表名称: "光伏环境气象站与关口表点表" }
  ]

  const pointDetails = buildPointDetails()

  const makeDevice = (
    id: number,
    name: string,
    addr: number,
    chanId: number,
    protoId: number,
    tableId: number,
    recruitType: number,
    useFlag = 1
  ): MockDevice => {
    const pt = pointDetails[tableId]
    return {
      装置序号: id,
      装置名称: name,
      装置地址: addr,
      通道号1: chanId,
      规约号: protoId,
      是否使用: useFlag,
      点表号: tableId,
      遥测数: pt ? pt.ycList.length : 0,
      遥信数: pt ? pt.yxList.length : 0,
      遥控数: pt ? pt.ykList.length : 0,
      遥脉数: pt ? pt.ydList.length : 0,
      同步时间间隔: 60,
      重试次数: 3,
      召全数据间隔: 300,
      召电度间隔: 900,
      等待数据时间: 1500,
      招收方式: recruitType,
      最大通讯错误次数: 5
    }
  }

  const devices: MockDevice[] = [
    makeDevice(1, "35kV #1主进线高压保护测控装置", 1, 1, 2, 1, 0),
    makeDevice(2, "35kV 光伏集电线G1保护测控", 2, 1, 2, 1, 0),
    makeDevice(3, "1#光伏箱变(35kV/0.8kV)智能测控", 1, 2, 3, 2, 0),
    makeDevice(4, "2#光伏箱变(35kV/0.8kV)智能测控", 2, 2, 3, 2, 0),
    makeDevice(5, "1区-01#组串逆变器(320kW)", 1, 3, 3, 3, 0),
    makeDevice(6, "1区-02#组串逆变器(320kW)", 2, 3, 3, 3, 0),
    makeDevice(7, "2区-01#组串逆变器(320kW)", 1, 4, 3, 3, 0),
    makeDevice(8, "1#集中式高压逆变器(3.125MW)", 1, 5, 1, 4, 0),
    makeDevice(9, "2#集中式高压逆变器(3.125MW)", 2, 5, 1, 4, 0),
    makeDevice(10, "0.4kV低压并网柜及储能PCS-1", 1, 6, 3, 5, 0),
    makeDevice(11, "1区-01#智能直流汇流箱(16路)", 11, 7, 4, 6, 0),
    makeDevice(12, "1区-02#智能直流汇流箱(16路)", 12, 7, 4, 6, 0),
    makeDevice(13, "光伏环境气象站与关口主表", 1, 8, 6, 7, 0),
    makeDevice(14, "省调IEC104远动数据转发站", 1, 9, 5, 1, 2),
    makeDevice(15, "AGC/AVC群控群调数据转发站", 2, 10, 5, 4, 2)
  ]

  // 预设转发装置14(省调IEC104)和15(AGC/AVC)的转发映射
  const forwardConfigs: Record<number, MockForwardConfig> = {
    14: {
      zfyc: [
        { 转发遥测号: 0, 来源装置号: 1, 来源遥测号: 3, 转发系数: 0.01, 遥测等级: 1 },
        { 转发遥测号: 1, 来源装置号: 1, 来源遥测号: 6, 转发系数: 0.1, 遥测等级: 1 },
        { 转发遥测号: 2, 来源装置号: 1, 来源遥测号: 9, 转发系数: 0.01, 遥测等级: 1 },
        { 转发遥测号: 3, 来源装置号: 1, 来源遥测号: 10, 转发系数: 0.01, 遥测等级: 1 },
        { 转发遥测号: 4, 来源装置号: 1, 来源遥测号: 12, 转发系数: 0.001, 遥测等级: 2 },
        { 转发遥测号: 5, 来源装置号: 1, 来源遥测号: 13, 转发系数: 0.01, 遥测等级: 2 },
        { 转发遥测号: 6, 来源装置号: 13, 来源遥测号: 1, 转发系数: 0.1, 遥测等级: 2 },
        { 转发遥测号: 7, 来源装置号: 13, 来源遥测号: 5, 转发系数: 0.1, 遥测等级: 2 },
        { 转发遥测号: 8, 来源装置号: 8, 来源遥测号: 9, 转发系数: 0.1, 遥测等级: 2 },
        { 转发遥测号: 9, 来源装置号: 9, 来源遥测号: 9, 转发系数: 0.1, 遥测等级: 2 }
      ],
      zfyx: [
        { 转发遥信号: 0, 来源装置号: 1, 来源遥信号: 0, 是否取反: 0 },
        { 转发遥信号: 1, 来源装置号: 1, 来源遥信号: 1, 是否取反: 0 },
        { 转发遥信号: 2, 来源装置号: 1, 来源遥信号: 5, 是否取反: 0 },
        { 转发遥信号: 3, 来源装置号: 1, 来源遥信号: 15, 是否取反: 0 },
        { 转发遥信号: 4, 来源装置号: 3, 来源遥信号: 0, 是否取反: 0 },
        { 转发遥信号: 5, 来源装置号: 8, 来源遥信号: 0, 是否取反: 0 },
        { 转发遥信号: 6, 来源装置号: 9, 来源遥信号: 0, 是否取反: 0 }
      ],
      zfdd: [
        { 转发电度号: 0, 来源装置号: 13, 来源电度号: 0, 转发系数: 0.1 },
        { 转发电度号: 1, 来源装置号: 13, 来源电度号: 1, 转发系数: 0.1 },
        { 转发电度号: 2, 来源装置号: 1, 来源电度号: 0, 转发系数: 0.1 }
      ],
      zfyk: [
        { 转发遥控号: 0, 来源装置号: 1, 来源遥控号: 0 },
        { 转发遥控号: 1, 来源装置号: 8, 来源遥控号: 3 },
        { 转发遥控号: 2, 来源装置号: 8, 来源遥控号: 4 }
      ]
    },
    15: (() => {
      const zfyc: MockForwardYc[] = [
        { 转发遥测号: 0, 来源装置号: 8, 来源遥测号: 9, 转发系数: 0.1, 遥测等级: 1 },
        { 转发遥测号: 1, 来源装置号: 8, 来源遥测号: 10, 转发系数: 0.1, 遥测等级: 1 },
        { 转发遥测号: 2, 来源装置号: 9, 来源遥测号: 9, 转发系数: 0.1, 遥测等级: 1 },
        { 转发遥测号: 3, 来源装置号: 1, 来源遥测号: 3, 转发系数: 0.01, 遥测等级: 1 },
        { 转发遥测号: 4, 来源装置号: 1, 来源遥测号: 13, 转发系数: 0.01, 遥测等级: 1 },
        { 转发遥测号: 5, 来源装置号: 10, 来源遥测号: 12, 转发系数: 0.1, 遥测等级: 2 },
        { 转发遥测号: 6, 来源装置号: 10, 来源遥测号: 6, 转发系数: 0.1, 遥测等级: 2 },
        { 转发遥测号: 7, 来源装置号: 1, 来源遥测号: 9, 转发系数: 0.01, 遥测等级: 1 },
        { 转发遥测号: 8, 来源装置号: 8, 来源遥测号: 13, 转发系数: 0.01, 遥测等级: 2 },
        { 转发遥测号: 9, 来源装置号: 13, 来源遥测号: 11, 转发系数: 0.01, 遥测等级: 2 }
      ]
      const invSources = [5, 6, 7, 8, 9]
      for (let i = 0; i < 20; i++) {
        const srcDev = invSources[i % invSources.length]
        zfyc.push({
          转发遥测号: 10 + i,
          来源装置号: srcDev,
          来源遥测号: srcDev >= 8 ? 9 : 16,
          转发系数: 0.1,
          遥测等级: 2
        })
      }

      const zfyx: MockForwardYx[] = [
        { 转发遥信号: 0, 来源装置号: 8, 来源遥信号: 0, 是否取反: 0 },
        { 转发遥信号: 1, 来源装置号: 1, 来源遥信号: 12, 是否取反: 0 },
        { 转发遥信号: 2, 来源装置号: 9, 来源遥信号: 0, 是否取反: 0 },
        { 转发遥信号: 3, 来源装置号: 10, 来源遥信号: 6, 是否取反: 0 },
        { 转发遥信号: 4, 来源装置号: 5, 来源遥信号: 0, 是否取反: 0 },
        { 转发遥信号: 5, 来源装置号: 6, 来源遥信号: 0, 是否取反: 0 },
        { 转发遥信号: 6, 来源装置号: 7, 来源遥信号: 0, 是否取反: 0 }
      ]

      const zfdd: MockForwardDd[] = [
        { 转发电度号: 0, 来源装置号: 8, 来源电度号: 0, 转发系数: 1 },
        { 转发电度号: 1, 来源装置号: 9, 来源电度号: 0, 转发系数: 1 },
        { 转发电度号: 2, 来源装置号: 13, 来源电度号: 0, 转发系数: 0.1 }
      ]

      const zfyk: MockForwardYk[] = [
        { 转发遥控号: 0, 来源装置号: 8, 来源遥控号: 3 },
        { 转发遥控号: 1, 来源装置号: 9, 来源遥控号: 3 },
        { 转发遥控号: 2, 来源装置号: 8, 来源遥控号: 4 },
        { 转发遥控号: 3, 来源装置号: 10, 来源遥控号: 3 }
      ]
      for (let i = 0; i < 20; i++) {
        const srcDev = invSources[i % invSources.length]
        zfyk.push({
          转发遥控号: 4 + i,
          来源装置号: srcDev,
          来源遥控号: srcDev >= 8 ? 3 : 1
        })
      }

      return { zfyc, zfyx, zfdd, zfyk }
    })()
  }

  // 初始化每个采集装置的 RTDB 实时测点值
  const rtdbPoints: Record<string, Record<string, MockRtdbPointState>> = {}
  for (const dev of devices) {
    if (dev.招收方式 === 2) continue
    const table = pointDetails[dev.点表号 || 0]
    if (!table) continue
    const devKey = String(dev.装置序号)
    rtdbPoints[devKey] = {}

    table.ycList.forEach((p) => {
      const init = calcInitialRawValue(dev, "yc", p.遥测点, pointDetails)
      rtdbPoints[devKey][`yc_${p.遥测点}`] = {
        baseRaw: init.baseRaw,
        val: init.baseRaw,
        oldVal: init.baseRaw,
        setflag: 0,
        changeflag: 0,
        locked: false,
        jitterPct: init.jitterPct
      }
    })
    table.yxList.forEach((p) => {
      const init = calcInitialRawValue(dev, "yx", p.遥信点, pointDetails)
      rtdbPoints[devKey][`yx_${p.遥信点}`] = {
        baseRaw: init.baseRaw,
        val: init.baseRaw,
        oldVal: init.baseRaw,
        setflag: 0,
        changeflag: 0,
        locked: false,
        jitterPct: 0
      }
    })
    table.ydList.forEach((p) => {
      const init = calcInitialRawValue(dev, "dd", p.电度点, pointDetails)
      rtdbPoints[devKey][`dd_${p.电度点}`] = {
        baseRaw: init.baseRaw,
        val: init.baseRaw,
        oldVal: init.baseRaw,
        setflag: 0,
        changeflag: 0,
        locked: false,
        jitterPct: init.jitterPct
      }
    })
  }

  const nowSec = Math.floor(Date.now() / 1000)
  const channelStats: Record<number, { state: number; rxCnt: number; txCnt: number; lastRd: number; lastWt: number }> =
    {}
  channels.forEach((c, idx) => {
    const isEnabled = c.是否使用 === 1
    channelStats[c.通道号] = {
      state: isEnabled ? 2 : 1, // 2=正常通讯中, 1=断开
      rxCnt: isEnabled ? 18420 + idx * 3450 : 0,
      txCnt: isEnabled ? 18415 + idx * 3440 : 0,
      lastRd: isEnabled ? nowSec - (idx % 3) : 0,
      lastWt: isEnabled ? nowSec - (idx % 2) : 0
    }
  })

  // 预置监控看板重点测点订阅
  const monitorSubscribe: MockMonitorSubItem[] = [
    // 35kV 主进线
    { 装置号: 1, 点号: 3, 类型: 0 },
    { 装置号: 1, 点号: 6, 类型: 0 },
    { 装置号: 1, 点号: 9, 类型: 0 },
    { 装置号: 1, 点号: 12, 类型: 0 },
    { 装置号: 1, 点号: 13, 类型: 0 },
    { 装置号: 1, 点号: 0, 类型: 1 },
    { 装置号: 1, 点号: 15, 类型: 1 },
    // 1#光伏箱变
    { 装置号: 3, 点号: 6, 类型: 0 },
    { 装置号: 3, 点号: 13, 类型: 0 },
    { 装置号: 3, 点号: 0, 类型: 1 },
    // 1区-01#组串逆变器
    { 装置号: 5, 点号: 0, 类型: 0 },
    { 装置号: 5, 点号: 16, 类型: 0 },
    { 装置号: 5, 点号: 20, 类型: 0 },
    { 装置号: 5, 点号: 21, 类型: 0 },
    { 装置号: 5, 点号: 0, 类型: 1 },
    // 1#集中式高压逆变器
    { 装置号: 8, 点号: 0, 类型: 0 },
    { 装置号: 8, 点号: 9, 类型: 0 },
    { 装置号: 8, 点号: 14, 类型: 0 },
    { 装置号: 8, 点号: 0, 类型: 1 },
    // 0.4kV低压并网与储能PCS
    { 装置号: 10, 点号: 0, 类型: 0 },
    { 装置号: 10, 点号: 6, 类型: 0 },
    { 装置号: 10, 点号: 12, 类型: 0 },
    { 装置号: 10, 点号: 0, 类型: 1 },
    // 气象站 & 关口主表
    { 装置号: 13, 点号: 0, 类型: 0 },
    { 装置号: 13, 点号: 1, 类型: 0 },
    { 装置号: 13, 点号: 3, 类型: 0 },
    { 装置号: 13, 点号: 5, 类型: 0 },
    { 装置号: 13, 点号: 11, 类型: 0 }
  ]

  const hisCfg: MockHisCfg = {
    used: 1,
    duration: 90,
    path: "/var/pskx/hisdata/pv_station",
    lastRecordTime: nowSec - 15
  }

  const demoTable: MockDemoTableRow[] = [
    {
      id: "1",
      username: "值长_张工",
      roles: "admin",
      phone: "13800138001",
      email: "zhang.ops@pv-station.local",
      status: true,
      createTime: "2026-01-12 08:30:00"
    },
    {
      id: "2",
      username: "运维_李工",
      roles: "editor",
      phone: "13800138002",
      email: "li.maint@pv-station.local",
      status: true,
      createTime: "2026-02-18 10:15:00"
    }
  ]

  return {
    chanTypes,
    protocols,
    channels,
    devices,
    pointTables,
    pointDetails,
    forwardConfigs,
    rtdbPoints,
    channelStats,
    monitorSubscribe,
    hisCfg,
    demoTable
  }
}

// 内存单例如需持久化，所有变更均写入 localStorage
let cachedDb: PvMockDb | null = null

export function getPvMockDb(): PvMockDb {
  if (cachedDb) return cachedDb
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      cachedDb = JSON.parse(raw) as PvMockDb
      if (cachedDb.forwardConfigs && (!cachedDb.forwardConfigs[15] || cachedDb.forwardConfigs[15].zfyc.length < 15)) {
        const fresh = createDefaultPvMockDb()
        cachedDb.forwardConfigs[15] = fresh.forwardConfigs[15]
        savePvMockDb()
      }
      return cachedDb
    }
  } catch (err) {
    console.warn("Failed to parse PV mock DB, reinitializing:", err)
  }
  cachedDb = createDefaultPvMockDb()
  savePvMockDb()
  return cachedDb
}

export function savePvMockDb(): void {
  if (!cachedDb) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedDb))
  } catch (err) {
    console.warn("Failed to save PV mock DB:", err)
  }
}

export function resetPvMockStore(): PvMockDb {
  cachedDb = createDefaultPvMockDb()
  savePvMockDb()
  return cachedDb
}

// 确保某个装置的所有实时测点条目在 rtdbPoints 中存在（新增装置或修改点表后调用）
export function ensureDeviceRtdbPoints(device: MockDevice): void {
  const db = getPvMockDb()
  if (device.招收方式 === 2) return
  const devKey = String(device.装置序号)
  if (!db.rtdbPoints[devKey]) db.rtdbPoints[devKey] = {}
  const map = db.rtdbPoints[devKey]
  const details = device.点表号 ? db.pointDetails[device.点表号] : undefined

  const ycCount = Math.max(device.遥测数 || 0, details?.ycList.length || 0)
  for (let i = 0; i < ycCount; i++) {
    if (!map[`yc_${i}`]) {
      const init = calcInitialRawValue(device, "yc", i, db.pointDetails)
      map[`yc_${i}`] = {
        baseRaw: init.baseRaw,
        val: init.baseRaw,
        oldVal: init.baseRaw,
        setflag: 0,
        changeflag: 0,
        locked: false,
        jitterPct: init.jitterPct
      }
    }
  }

  const yxCount = Math.max(device.遥信数 || 0, details?.yxList.length || 0)
  for (let i = 0; i < yxCount; i++) {
    if (!map[`yx_${i}`]) {
      const init = calcInitialRawValue(device, "yx", i, db.pointDetails)
      map[`yx_${i}`] = {
        baseRaw: init.baseRaw,
        val: init.baseRaw,
        oldVal: init.baseRaw,
        setflag: 0,
        changeflag: 0,
        locked: false,
        jitterPct: 0
      }
    }
  }

  const ddCount = Math.max(device.遥脉数 || 0, details?.ydList.length || 0)
  for (let i = 0; i < ddCount; i++) {
    if (!map[`dd_${i}`]) {
      const init = calcInitialRawValue(device, "dd", i, db.pointDetails)
      map[`dd_${i}`] = {
        baseRaw: init.baseRaw,
        val: init.baseRaw,
        oldVal: init.baseRaw,
        setflag: 0,
        changeflag: 0,
        locked: false,
        jitterPct: init.jitterPct
      }
    }
  }
}

// 刷新实时波动与通道帧统计（节流：每 800ms 最多推进一次）
let lastTickAt = 0
export function tickPvSimulation(force = false): void {
  const now = Date.now()
  if (!force && now - lastTickAt < 800) return
  lastTickAt = now

  const db = getPvMockDb()
  const nowSec = Math.floor(now / 1000)

  // 更新通道收发帧与状态
  for (const ch of db.channels) {
    if (!db.channelStats[ch.通道号]) {
      db.channelStats[ch.通道号] = {
        state: ch.是否使用 === 1 ? 2 : 1,
        rxCnt: ch.是否使用 === 1 ? 1200 : 0,
        txCnt: ch.是否使用 === 1 ? 1200 : 0,
        lastRd: nowSec,
        lastWt: nowSec
      }
    }
    const stat = db.channelStats[ch.通道号]
    if (ch.是否使用 === 1) {
      stat.state = 2
      stat.rxCnt += Math.floor(Math.random() * 5) + 1
      stat.txCnt += Math.floor(Math.random() * 5) + 1
      stat.lastRd = nowSec
      stat.lastWt = nowSec
    } else {
      stat.state = 1
    }
  }

  // 轻微更新未锁定的遥测/电度实时值
  for (const dev of db.devices) {
    if (dev.招收方式 === 2 || dev.是否使用 !== 1) continue
    ensureDeviceRtdbPoints(dev)
    const devMap = db.rtdbPoints[String(dev.装置序号)]
    if (!devMap) continue

    for (const [key, pt] of Object.entries(devMap)) {
      if (pt.locked) continue
      if (key.startsWith("yc_") && pt.jitterPct > 0) {
        const delta = Math.round((Math.random() - 0.5) * 2 * pt.baseRaw * pt.jitterPct)
        const nextVal = pt.baseRaw + delta
        if (nextVal !== pt.val) {
          pt.oldVal = pt.val
          pt.val = nextVal
          pt.changeflag = 255
        } else {
          pt.changeflag = 0
        }
      } else if (key.startsWith("dd_")) {
        // 电度缓慢累加
        if (Math.random() < 0.25) {
          pt.oldVal = pt.val
          pt.val += 1
          pt.changeflag = 255
        }
      }
    }
  }

  db.hisCfg.lastRecordTime = nowSec - 5
}
