<template>
  <div class="app-container">
    <!-- 搜索栏 -->
    <el-card v-loading="loading" shadow="never" class="search-wrapper">
      <el-form :inline="true" :model="searchData">
        <el-form-item label="装置名称">
          <el-input v-model="searchData.deviceName" placeholder="请输入装置名称" clearable />
        </el-form-item>
        <el-form-item label="装置号">
          <el-input v-model="searchData.deviceId" placeholder="请输入装置号" clearable />
        </el-form-item>
        <el-form-item label="所属通道">
          <el-select v-model="searchData.channelId" placeholder="请选择通道" clearable filterable style="width: 180px">
            <el-option
              v-for="item in channels"
              :key="item.通道号"
              :label="`[${item.通道号}] ${item.通道名称}`"
              :value="item.通道号"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="招收方式">
          <el-select v-model="searchData.recruitType" placeholder="请选择招收方式" clearable style="width: 120px">
            <el-option label="采集" :value="0" />
            <el-option label="监听" :value="1" />
            <el-option label="转发" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
          <el-button :icon="Refresh" @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 主表格 -->
    <el-card v-loading="loading" shadow="never" class="table-card">
      <div class="toolbar-wrapper">
        <div>
          <el-button type="primary" :icon="CirclePlus" @click="showCreateDeviceDialog">新增装置</el-button>
          <el-button
            type="danger"
            :icon="Delete"
            @click="batchDeleteDevices"
            :disabled="selectedDeviceIds.length === 0"
          >
            批量删除 ({{ selectedDeviceIds.length }})
          </el-button>
          <el-button type="warning" :icon="Delete" @click="deleteAllDevices" :disabled="tableData.length === 0">
            全部删除
          </el-button>
        </div>
        <div>
          <el-tooltip content="刷新数据">
            <el-button type="primary" :icon="RefreshRight" circle @click="getTableData" />
          </el-tooltip>
        </div>
      </div>

      <div class="table-wrapper">
        <el-table
          :data="paginatedTableData"
          row-key="装置序号"
          border
          height="100%"
          @selection-change="handleSelectionChange"
          @cell-click="handleCellClick"
          @cell-contextmenu="handleCellContextMenu"
          ref="deviceTableRef"
        >
          <el-table-column type="selection" width="55" align="center" />

          <el-table-column type="index" label="序号" width="60" align="center" fixed="left" />

          <!-- 装置序号 -->
          <el-table-column prop="装置序号" label="装置号" width="100" align="center" />

          <!-- 装置名称 -->
          <el-table-column prop="装置名称" label="装置名称" min-width="180">
            <template #default="{ row }">
              <div @dblclick.stop="startDeviceEdit(row, '装置名称')" class="editable-cell">
                <span v-if="editingDevice !== row || editingField !== '装置名称'">{{ row.装置名称 }}</span>
                <el-input
                  v-else
                  v-model="editingValue"
                  size="small"
                  style="width: 100%"
                  @blur="saveDeviceEdit(row, '装置名称')"
                  @keyup.enter="saveDeviceEdit(row, '装置名称')"
                  ref="editInputRef"
                />
              </div>
            </template>
          </el-table-column>

          <!-- 装置地址 -->
          <el-table-column prop="装置地址" label="装置地址" width="100" align="center">
            <template #default="{ row }">
              <div
                @dblclick.stop="startDeviceEdit(row, '装置地址')"
                class="editable-cell"
                style="justify-content: center"
              >
                <span v-if="editingDevice !== row || editingField !== '装置地址'">{{ row.装置地址 }}</span>
                <el-input-number
                  v-else
                  v-model="editingValue"
                  :min="1"
                  :max="255"
                  size="small"
                  controls-position="right"
                  style="width: 100%"
                  @blur="saveDeviceEdit(row, '装置地址')"
                  @keyup.enter="saveDeviceEdit(row, '装置地址')"
                  ref="editInputNumberRef"
                />
              </div>
            </template>
          </el-table-column>

          <!-- 所属通道 -->
          <el-table-column prop="通道名称" label="所属通道" width="180">
            <template #default="{ row }">
              <div @dblclick.stop="startDeviceChannelEdit(row)" class="editable-cell">
                <span v-if="editingDevice !== row || editingField !== '通道号1'">{{ row.通道名称 }}</span>
                <el-select
                  v-else
                  v-model="editingValue"
                  placeholder="选择通道"
                  filterable
                  size="small"
                  style="width: 100%"
                  @change="saveDeviceEdit(row, '通道号1')"
                  @blur="cancelDeviceEdit"
                  ref="editSelectRef"
                >
                  <el-option
                    v-for="item in channels"
                    :key="item.通道号"
                    :label="`[${item.通道号}] ${item.通道名称}`"
                    :value="item.通道号"
                  />
                </el-select>
              </div>
            </template>
          </el-table-column>

          <!-- 规约 -->
          <el-table-column prop="规约名" label="规约" width="200">
            <template #default="{ row }">
              <div @dblclick.stop="startDeviceProtocolEdit(row)" class="editable-cell">
                <span v-if="editingDevice !== row || editingField !== '规约号'">{{ row.规约名 }}</span>
                <el-select
                  v-else
                  v-model="editingValue"
                  placeholder="选择规约"
                  filterable
                  size="small"
                  style="width: 100%"
                  @change="saveDeviceEdit(row, '规约号')"
                  @blur="cancelDeviceEdit"
                  ref="editSelectRef"
                >
                  <el-option v-for="item in protocols" :key="item.规约号" :label="item.规约名" :value="item.规约号" />
                </el-select>
              </div>
            </template>
          </el-table-column>

          <!-- 点表 -->
          <el-table-column prop="点表名称" label="点表" width="180">
            <template #default="{ row }">
              <div @dblclick.stop="startDevicePointEdit(row)" class="editable-cell">
                <span v-if="editingDevice !== row || editingField !== '点表号'">{{ row.点表名称 || "无" }}</span>
                <el-select
                  v-else
                  v-model="editingValue"
                  placeholder="选择点表"
                  filterable
                  clearable
                  size="small"
                  style="width: 100%"
                  @change="saveDeviceEdit(row, '点表号')"
                  @blur="cancelDeviceEdit"
                  ref="editSelectRef"
                >
                  <el-option
                    v-for="item in pointLists"
                    :key="item.点表号"
                    :label="item.点表名称"
                    :value="item.点表号"
                  />
                </el-select>
              </div>
            </template>
          </el-table-column>

          <!-- 招收方式 -->
          <el-table-column prop="招收方式" label="招收方式" width="100" align="center">
            <template #default="{ row }">
              <div
                @dblclick.stop="startDeviceEdit(row, '招收方式')"
                class="editable-cell"
                style="justify-content: center"
              >
                <span v-if="editingDevice !== row || editingField !== '招收方式'">
                  <el-tag :type="row.招收方式 === 2 ? 'warning' : row.招收方式 === 1 ? 'info' : 'success'" size="small">
                    {{ row.招收方式 === 0 ? "采集" : row.招收方式 === 1 ? "监听" : "转发" }}
                  </el-tag>
                </span>
                <el-select
                  v-else
                  v-model="editingValue"
                  size="small"
                  style="width: 100px"
                  @change="saveDeviceEdit(row, '招收方式')"
                  @blur="cancelDeviceEdit"
                  ref="editSelectRef"
                >
                  <el-option label="采集" :value="0" />
                  <el-option label="监听" :value="1" />
                  <el-option label="转发" :value="2" />
                </el-select>
              </div>
            </template>
          </el-table-column>

          <!-- 是否使用 -->
          <el-table-column prop="是否使用" label="状态" width="100" align="center">
            <template #default="{ row }">
              <div
                @dblclick.stop="startDeviceEdit(row, '是否使用')"
                class="editable-cell"
                style="justify-content: center"
              >
                <span v-if="editingDevice !== row || editingField !== '是否使用'">
                  <el-tag :type="row.是否使用 === 1 ? 'success' : 'danger'" effect="plain" size="small">
                    {{ row.是否使用 === 1 ? "启用" : "禁用" }}
                  </el-tag>
                </span>
                <el-select
                  v-else
                  v-model="editingValue"
                  size="small"
                  style="width: 80px"
                  @change="saveDeviceEdit(row, '是否使用')"
                  @blur="cancelDeviceEdit"
                  ref="editSelectRef"
                >
                  <el-option label="启用" :value="1" />
                  <el-option label="禁用" :value="0" />
                </el-select>
              </div>
            </template>
          </el-table-column>

          <!-- 遥测数 -->
          <el-table-column prop="遥测数" label="遥测数" width="120" align="center">
            <template #default="{ row }">
              <div
                @dblclick.stop="startDeviceEdit(row, '遥测数')"
                class="editable-cell"
                style="justify-content: center"
              >
                <span v-if="editingDevice !== row || editingField !== '遥测数'">{{ row.遥测数 }}</span>
                <el-input-number
                  v-else
                  v-model="editingValue"
                  :min="0"
                  size="small"
                  controls-position="right"
                  style="width: 100%"
                  @blur="saveDeviceEdit(row, '遥测数')"
                  @keyup.enter="saveDeviceEdit(row, '遥测数')"
                  ref="editInputNumberRef"
                />
              </div>
            </template>
          </el-table-column>

          <!-- 遥信数 -->
          <el-table-column prop="遥信数" label="遥信数" width="120" align="center">
            <template #default="{ row }">
              <div
                @dblclick.stop="startDeviceEdit(row, '遥信数')"
                class="editable-cell"
                style="justify-content: center"
              >
                <span v-if="editingDevice !== row || editingField !== '遥信数'">{{ row.遥信数 }}</span>
                <el-input-number
                  v-else
                  v-model="editingValue"
                  :min="0"
                  size="small"
                  controls-position="right"
                  style="width: 100%"
                  @blur="saveDeviceEdit(row, '遥信数')"
                  @keyup.enter="saveDeviceEdit(row, '遥信数')"
                  ref="editInputNumberRef"
                />
              </div>
            </template>
          </el-table-column>

          <!-- 遥控数 -->
          <el-table-column prop="遥控数" label="遥控数" width="120" align="center">
            <template #default="{ row }">
              <div
                @dblclick.stop="startDeviceEdit(row, '遥控数')"
                class="editable-cell"
                style="justify-content: center"
              >
                <span v-if="editingDevice !== row || editingField !== '遥控数'">{{ row.遥控数 }}</span>
                <el-input-number
                  v-else
                  v-model="editingValue"
                  :min="0"
                  size="small"
                  controls-position="right"
                  style="width: 100%"
                  @blur="saveDeviceEdit(row, '遥控数')"
                  @keyup.enter="saveDeviceEdit(row, '遥控数')"
                  ref="editInputNumberRef"
                />
              </div>
            </template>
          </el-table-column>

          <!-- 遥脉数 -->
          <el-table-column prop="遥脉数" label="遥脉数" width="120" align="center">
            <template #default="{ row }">
              <div
                @dblclick.stop="startDeviceEdit(row, '遥脉数')"
                class="editable-cell"
                style="justify-content: center"
              >
                <span v-if="editingDevice !== row || editingField !== '遥脉数'">{{ row.遥脉数 }}</span>
                <el-input-number
                  v-else
                  v-model="editingValue"
                  :min="0"
                  size="small"
                  controls-position="right"
                  style="width: 100%"
                  @blur="saveDeviceEdit(row, '遥脉数')"
                  @keyup.enter="saveDeviceEdit(row, '遥脉数')"
                  ref="editInputNumberRef"
                />
              </div>
            </template>
          </el-table-column>

          <!-- 同步时间间隔 -->
          <el-table-column prop="同步时间间隔" label="同步间隔" width="110" align="center">
            <template #default="{ row }">
              <div
                @dblclick.stop="startDeviceEdit(row, '同步时间间隔')"
                class="editable-cell"
                style="justify-content: center"
              >
                <span v-if="editingDevice !== row || editingField !== '同步时间间隔'">{{ row.同步时间间隔 }}</span>
                <el-input-number
                  v-else
                  v-model="editingValue"
                  :min="0"
                  size="small"
                  controls-position="right"
                  style="width: 100%"
                  @blur="saveDeviceEdit(row, '同步时间间隔')"
                  @keyup.enter="saveDeviceEdit(row, '同步时间间隔')"
                  ref="editInputNumberRef"
                />
              </div>
            </template>
          </el-table-column>

          <!-- 重试次数 -->
          <el-table-column prop="重试次数" label="重试次数" width="100" align="center">
            <template #default="{ row }">
              <div
                @dblclick.stop="startDeviceEdit(row, '重试次数')"
                class="editable-cell"
                style="justify-content: center"
              >
                <span v-if="editingDevice !== row || editingField !== '重试次数'">{{ row.重试次数 }}</span>
                <el-input-number
                  v-else
                  v-model="editingValue"
                  size="small"
                  controls-position="right"
                  style="width: 100%"
                  @blur="saveDeviceEdit(row, '重试次数')"
                  @keyup.enter="saveDeviceEdit(row, '重试次数')"
                  ref="editInputNumberRef"
                />
              </div>
            </template>
          </el-table-column>

          <!-- 召全数据间隔 -->
          <el-table-column prop="召全数据间隔" label="召全数据间隔" width="120" align="center">
            <template #default="{ row }">
              <div
                @dblclick.stop="startDeviceEdit(row, '召全数据间隔')"
                class="editable-cell"
                style="justify-content: center"
              >
                <span v-if="editingDevice !== row || editingField !== '召全数据间隔'">{{ row.召全数据间隔 }}</span>
                <el-input-number
                  v-else
                  v-model="editingValue"
                  size="small"
                  controls-position="right"
                  style="width: 100%"
                  @blur="saveDeviceEdit(row, '召全数据间隔')"
                  @keyup.enter="saveDeviceEdit(row, '召全数据间隔')"
                  ref="editInputNumberRef"
                />
              </div>
            </template>
          </el-table-column>

          <!-- 召电度间隔 -->
          <el-table-column prop="召电度间隔" label="召电度间隔" width="100" align="center">
            <template #default="{ row }">
              <div
                @dblclick.stop="startDeviceEdit(row, '召电度间隔')"
                class="editable-cell"
                style="justify-content: center"
              >
                <span v-if="editingDevice !== row || editingField !== '召电度间隔'">{{ row.召电度间隔 }}</span>
                <el-input-number
                  v-else
                  v-model="editingValue"
                  size="small"
                  controls-position="right"
                  style="width: 100%"
                  @blur="saveDeviceEdit(row, '召电度间隔')"
                  @keyup.enter="saveDeviceEdit(row, '召电度间隔')"
                  ref="editInputNumberRef"
                />
              </div>
            </template>
          </el-table-column>

          <!-- 等待数据时间 -->
          <el-table-column prop="等待数据时间" label="等待数据时间" width="120" align="center">
            <template #default="{ row }">
              <div
                @dblclick.stop="startDeviceEdit(row, '等待数据时间')"
                class="editable-cell"
                style="justify-content: center"
              >
                <span v-if="editingDevice !== row || editingField !== '等待数据时间'">{{ row.等待数据时间 }}</span>
                <el-input-number
                  v-else
                  v-model="editingValue"
                  size="small"
                  controls-position="right"
                  style="width: 100%"
                  @blur="saveDeviceEdit(row, '等待数据时间')"
                  @keyup.enter="saveDeviceEdit(row, '等待数据时间')"
                  ref="editInputNumberRef"
                />
              </div>
            </template>
          </el-table-column>

          <!-- 最大通讯错误次数 -->
          <el-table-column prop="最大通讯错误次数" label="最大错误次数" width="130" align="center">
            <template #default="{ row }">
              <div
                @dblclick.stop="startDeviceEdit(row, '最大通讯错误次数')"
                class="editable-cell"
                style="justify-content: center"
              >
                <span v-if="editingDevice !== row || editingField !== '最大通讯错误次数'">{{
                  row.最大通讯错误次数
                }}</span>
                <el-input-number
                  v-else
                  v-model="editingValue"
                  :min="1"
                  :max="100"
                  size="small"
                  controls-position="right"
                  style="width: 100%"
                  @blur="saveDeviceEdit(row, '最大通讯错误次数')"
                  @keyup.enter="saveDeviceEdit(row, '最大通讯错误次数')"
                  ref="editInputNumberRef"
                />
              </div>
            </template>
          </el-table-column>

          <el-table-column label="操作" width="120" align="center" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link size="small" @click="editDeviceDialog(row)">编辑</el-button>
              <el-button type="danger" link size="small" @click="deleteDevice(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>

        <!-- 在 el-table 后面添加右击菜单（和分页同级） -->
        <Teleport to="body">
          <div
            v-show="contextMenuVisible"
            class="context-menu"
            :style="{ left: contextMenuX + 'px', top: contextMenuY + 'px' }"
            @click.stop
          >
            <div class="context-menu-item" @click="handleFillDown">同列填充</div>
            <div class="context-menu-item" v-if="isNumericColumn" @click="handleFillIncrement">同列递增</div>
          </div>
        </Teleport>
      </div>

      <!-- 分页 -->
      <div class="pager-wrapper" v-if="tableData.length > 0">
        <el-pagination
          background
          :page-sizes="[10, 20, 50, 100]"
          :page-size="pageSize"
          :total="tableData.length"
          :current-page="currentPage"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 装置编辑/新增对话框 -->
    <el-dialog
      v-model="deviceDialogVisible"
      :title="deviceDialogTitle"
      width="1000px"
      @closed="resetDeviceForm"
      draggable
      :modal="true"
      class="draggable-dialog device-dialog"
      :lock-scroll="false"
    >
      <el-form ref="deviceFormRef" :model="currentDevice" :rules="deviceRules" label-width="140px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="装置序号" prop="装置序号" v-if="currentDevice.装置序号">
              <el-input v-model="currentDevice.装置序号" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="装置名称" prop="装置名称">
              <el-input v-model="currentDevice.装置名称" placeholder="请输入装置名称" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="装置地址" prop="装置地址">
              <el-input-number v-model="currentDevice.装置地址" :min="1" :max="255" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="所属通道" prop="通道号1">
              <el-select v-model="currentDevice.通道号1" placeholder="请选择通道" filterable>
                <el-option
                  v-for="item in channels"
                  :key="item.通道号"
                  :label="`[${item.通道号}] ${item.通道名称}`"
                  :value="item.通道号"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="规约" prop="规约号">
              <el-select v-model="currentDevice.规约号" placeholder="请选择规约" filterable>
                <el-option v-for="item in protocols" :key="item.规约号" :label="item.规约名" :value="item.规约号" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="是否使用" prop="是否使用">
              <el-select v-model="currentDevice.是否使用">
                <el-option label="启用" :value="1" />
                <el-option label="禁用" :value="0" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="点表" prop="点表号">
              <el-select v-model="currentDevice.点表号" placeholder="请选择点表" filterable clearable>
                <el-option v-for="item in pointLists" :key="item.点表号" :label="item.点表名称" :value="item.点表号" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="招收方式" prop="招收方式">
              <el-select v-model="currentDevice.招收方式">
                <el-option label="采集" :value="0" />
                <el-option label="监听" :value="1" />
                <el-option label="转发" :value="2" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="遥测数" prop="遥测数">
              <el-input-number v-model="currentDevice.遥测数" :min="0" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="遥信数" prop="遥信数">
              <el-input-number v-model="currentDevice.遥信数" :min="0" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="遥控数" prop="遥控数">
              <el-input-number v-model="currentDevice.遥控数" :min="0" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="遥脉数" prop="遥脉数">
              <el-input-number v-model="currentDevice.遥脉数" :min="0" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="同步时间间隔" prop="同步时间间隔">
              <el-input-number v-model="currentDevice.同步时间间隔" :min="0" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="重试次数" prop="重试次数">
              <el-input-number v-model="currentDevice.重试次数" :min="1" :max="10" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="召全数据间隔" prop="召全数据间隔">
              <el-input-number v-model="currentDevice.召全数据间隔" :min="0" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="召电度间隔" prop="召电度间隔">
              <el-input-number v-model="currentDevice.召电度间隔" :min="0" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="等待数据时间" prop="等待数据时间">
              <el-input-number v-model="currentDevice.等待数据时间" :min="1" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="最大通讯错误次数" prop="最大通讯错误次数">
              <el-input-number v-model="currentDevice.最大通讯错误次数" :min="1" :max="100" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="deviceDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveDevice" :loading="saveLoading">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted, onBeforeUnmount, computed, nextTick } from "vue"

defineOptions({
  name: "装置"
})
import { ElMessage, ElMessageBox, type FormInstance, type TableInstance } from "element-plus"
import { Search, Refresh, CirclePlus, RefreshRight, Delete } from "@element-plus/icons-vue"
import {
  getAllChannelFromDB,
  getAllProtocolFromDB,
  getAllPointDescTable,
  getAllDeviceFromDB,
  updateDeviceApi,
  createDeviceApi,
  deleteDeviceByIdApi
} from "@/api/pskxDB"

const loading = ref(false)
const saveLoading = ref(false)

// 数据存储
const channels = ref<any[]>([])
const protocols = ref<any[]>([])
const pointLists = ref<any[]>([])
const devices = ref<any[]>([])
const tableData = ref<any[]>([])

// 分页
const currentPage = ref(1)
const pageSize = ref(20)
const paginatedTableData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return tableData.value.slice(start, start + pageSize.value)
})

// 选中删除
const selectedDeviceIds = ref<number[]>([])
const deviceTableRef = ref<TableInstance>()

// 搜索条件
const searchData = reactive({
  deviceName: "",
  deviceId: "",
  channelId: undefined as number | undefined,
  recruitType: undefined as number | undefined
})

// 对话框控制
const deviceDialogVisible = ref(false)
const deviceDialogTitle = ref("新增装置")

// 单元格编辑相关
const editingDevice = ref<any>(null)
const editingField = ref("")
const editingValue = ref<any>(null)
const editInputRef = ref<any>(null)
const editInputNumberRef = ref<any>(null)
const editSelectRef = ref<any>(null)

// 当前编辑的对象
const currentDevice = ref<any>({
  装置名称: "",
  装置地址: 1,
  通道号1: undefined,
  规约号: undefined,
  是否使用: 1,
  点表号: "-1",
  遥测数: 0,
  遥信数: 0,
  遥控数: 0,
  遥脉数: 0,
  同步时间间隔: 60,
  重试次数: 3,
  召全数据间隔: 60,
  召电度间隔: 60,
  等待数据时间: 3,
  招收方式: 0,
  最大通讯错误次数: 5
})

// 表单引用
const deviceFormRef = ref<FormInstance>()

// 表单验证规则
const deviceRules = {
  装置名称: [{ required: true, message: "请输入装置名称", trigger: "blur" }],
  装置地址: [{ required: true, message: "请输入装置地址", trigger: "blur" }],
  通道号1: [{ required: true, message: "请选择所属通道", trigger: "change" }],
  规约号: [{ required: true, message: "请选择规约", trigger: "change" }]
}

// 构建表格数据
const buildTableData = () => {
  const data = devices.value.map((device: any) => {
    const channel = channels.value.find((c: any) => c.通道号 === device.通道号1)
    const protocol = protocols.value.find((p: any) => p.规约号 === device.规约号)
    const pointList = pointLists.value.find((pl: any) => pl.点表号 === device.点表号)

    return {
      ...device,
      通道名称: channel?.通道名称 || "未知",
      规约名: protocol?.规约名 || "未知",
      点表名称: pointList?.点表名称 || "无"
    }
  })

  let filteredData = data
  if (searchData.deviceName) {
    filteredData = filteredData.filter((item) => item.装置名称?.includes(searchData.deviceName))
  }
  if (searchData.deviceId) {
    filteredData = filteredData.filter((item) => String(item.装置序号).includes(searchData.deviceId))
  }
  if (searchData.channelId !== undefined) {
    filteredData = filteredData.filter((item) => item.通道号1 === searchData.channelId)
  }
  if (searchData.recruitType !== undefined) {
    filteredData = filteredData.filter((item) => item.招收方式 === searchData.recruitType)
  }

  tableData.value = filteredData
  currentPage.value = 1
}

// 获取所有数据
const getTableData = async () => {
  loading.value = true
  try {
    const [channelRes, protocolRes, pointListRes, deviceRes] = await Promise.all([
      getAllChannelFromDB(),
      getAllProtocolFromDB(),
      getAllPointDescTable(),
      getAllDeviceFromDB()
    ])

    if (channelRes.code === 0) {
      channels.value = channelRes.data || []
    }
    if (protocolRes.code === 0) {
      protocols.value = protocolRes.data || []
    }
    if (pointListRes.code === 0) {
      pointLists.value = pointListRes.data || []
    }
    if (deviceRes.code === 0) {
      devices.value = deviceRes.data || []
    }

    buildTableData()
  } catch (error) {
    console.error("获取数据失败:", error)
    ElMessage.error("获取数据失败")
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  buildTableData()
}

const resetSearch = () => {
  searchData.deviceName = ""
  searchData.deviceId = ""
  searchData.channelId = undefined
  searchData.recruitType = undefined
  handleSearch()
}

// 分页处理
const handleSizeChange = (size: number) => {
  pageSize.value = size
  currentPage.value = 1
}

const handleCurrentChange = (page: number) => {
  currentPage.value = page
}

// 选中变化
const handleSelectionChange = (selection: any[]) => {
  selectedDeviceIds.value = selection.map((item) => item.装置序号)
}

// 复选框点击单元格选中
const handleCellClick = (row: any, column: any, cell: any, event: MouseEvent) => {
  if (column.type === "selection") {
    const target = event.target as HTMLElement
    const isCheckbox =
      target.classList.contains("el-checkbox__inner") || target.classList.contains("el-checkbox__input")
    if (!isCheckbox) {
      const table = deviceTableRef.value
      if (table) {
        table.toggleRowSelection(row, undefined)
      }
    }
  }
}

// 批量删除
const batchDeleteDevices = () => {
  if (selectedDeviceIds.value.length === 0) return

  ElMessageBox.confirm(`确定要删除选中的 ${selectedDeviceIds.value.length} 个装置吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning"
  }).then(async () => {
    try {
      await Promise.all(selectedDeviceIds.value.map((id) => deleteDeviceByIdApi(id)))
      ElMessage.success("删除成功")
      selectedDeviceIds.value = []
      await getTableData()
    } catch (error) {
      console.error("删除失败:", error)
      ElMessage.error("删除失败")
    }
  })
}

// 全部删除
const deleteAllDevices = () => {
  ElMessageBox.confirm(`确定要删除全部 ${tableData.value.length} 个装置吗？此操作不可恢复！`, "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning"
  }).then(async () => {
    try {
      await Promise.all(tableData.value.map((device) => deleteDeviceByIdApi(device.装置序号)))
      ElMessage.success("全部删除成功")
      await getTableData()
    } catch (error) {
      console.error("删除失败:", error)
      ElMessage.error("删除失败")
    }
  })
}

// ==================== 单元格编辑功能 ====================
const startDeviceEdit = (row: any, field: string) => {
  cancelDeviceEdit()
  editingDevice.value = row
  editingField.value = field
  editingValue.value = row[field]

  nextTick(() => {
    if (editInputRef.value) {
      const input = editInputRef.value.$el?.querySelector("input")
      if (input) input.focus()
    } else if (editInputNumberRef.value) {
      const input = editInputNumberRef.value.$el?.querySelector("input")
      if (input) input.focus()
    } else if (editSelectRef.value) {
      editSelectRef.value.focus()
    }
  })
}

const startDeviceChannelEdit = (row: any) => {
  cancelDeviceEdit()
  editingDevice.value = row
  editingField.value = "通道号1"
  editingValue.value = row.通道号1
  nextTick(() => {
    if (editSelectRef.value) {
      editSelectRef.value.focus()
    }
  })
}

const startDeviceProtocolEdit = (row: any) => {
  cancelDeviceEdit()
  editingDevice.value = row
  editingField.value = "规约号"
  editingValue.value = row.规约号
  nextTick(() => {
    if (editSelectRef.value) {
      editSelectRef.value.focus()
    }
  })
}

const startDevicePointEdit = (row: any) => {
  cancelDeviceEdit()
  editingDevice.value = row
  editingField.value = "点表号"
  editingValue.value = row.点表号
  nextTick(() => {
    if (editSelectRef.value) {
      editSelectRef.value.focus()
    }
  })
}

const saveDeviceEdit = async (row: any, field: string) => {
  const newValue = editingValue.value
  const oldValue = row[field]

  if (oldValue === newValue) {
    cancelDeviceEdit()
    return
  }

  row[field] = newValue

  // 如果是点表号变化，同时更新显示名称
  if (field === "点表号") {
    const pointList = pointLists.value.find((p: any) => p.点表号 === newValue)
    row.点表名称 = pointList?.点表名称 || "无"
  }

  // 如果是规约号变化，同时更新规约名
  if (field === "规约号") {
    const protocol = protocols.value.find((p: any) => p.规约号 === newValue)
    row.规约名 = protocol?.规约名 || "未知"
  }

  // 如果是通道号变化，同时更新通道名称
  if (field === "通道号1") {
    const channel = channels.value.find((c: any) => c.通道号 === newValue)
    row.通道名称 = channel?.通道名称 || "未知"
  }

  const updateData = {
    装置序号: row.装置序号,
    装置名称: row.装置名称,
    装置地址: row.装置地址,
    通道号1: row.通道号1,
    规约号: row.规约号,
    是否使用: row.是否使用,
    点表号: row.点表号,
    遥测数: row.遥测数,
    遥信数: row.遥信数,
    遥控数: row.遥控数,
    遥脉数: row.遥脉数,
    同步时间间隔: row.同步时间间隔,
    重试次数: row.重试次数,
    召全数据间隔: row.召全数据间隔,
    召电度间隔: row.召电度间隔,
    等待数据时间: row.等待数据时间,
    招收方式: row.招收方式,
    最大通讯错误次数: row.最大通讯错误次数
  }

  try {
    await updateDeviceApi(updateData)
    ElMessage.success("更新成功")
    await getTableData()
  } catch (error) {
    console.error("保存失败:", error)
    ElMessage.error("保存失败")
    row[field] = oldValue
  }

  cancelDeviceEdit()
}

const cancelDeviceEdit = () => {
  editingDevice.value = null
  editingField.value = ""
  editingValue.value = null
}

// 显示新增装置对话框
const showCreateDeviceDialog = () => {
  deviceDialogTitle.value = "新增装置"

  // 自动计算下一个装置序号
  const maxSeq = devices.value.length > 0 ? Math.max(...devices.value.map((d) => d.装置序号)) : 0

  const len = devices.value.length
  if (len > 0) {
    const lastDev = devices.value[len - 1]
    currentDevice.value = JSON.parse(JSON.stringify(lastDev))
    currentDevice.value.装置序号 = maxSeq + 1
  } else {
    currentDevice.value = {
      装置序号: maxSeq + 1,
      装置名称: "",
      装置地址: 1,
      通道号1: channels.value.length > 0 ? channels.value[0].通道号 : undefined,
      规约号: undefined,
      是否使用: 1,
      点表号: "-1",
      遥测数: 0,
      遥信数: 0,
      遥控数: 0,
      遥脉数: 0,
      同步时间间隔: 60,
      重试次数: 3,
      召全数据间隔: 60,
      召电度间隔: 60,
      等待数据时间: 3,
      招收方式: 0,
      最大通讯错误次数: 5
    }
  }

  deviceDialogVisible.value = true
}

// 编辑装置（弹框方式）
const editDeviceDialog = (row: any) => {
  deviceDialogTitle.value = "编辑装置"
  currentDevice.value = { ...row }
  deviceDialogVisible.value = true
}

const saveDevice = async () => {
  await deviceFormRef.value?.validate()
  saveLoading.value = true
  try {
    if (deviceDialogTitle.value !== "新增装置") {
      await updateDeviceApi(currentDevice.value)
      ElMessage.success("更新成功")
    } else {
      await createDeviceApi(currentDevice.value)
      ElMessage.success("新增成功")
    }
    deviceDialogVisible.value = false
    await getTableData()
  } catch (error) {
    console.error("保存失败:", error)
    ElMessage.error("保存失败")
  } finally {
    saveLoading.value = false
  }
}

const deleteDevice = (row: any) => {
  ElMessageBox.confirm(`确定要删除装置 "${row.装置名称}" 吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    lockScroll: false
  }).then(async () => {
    try {
      await deleteDeviceByIdApi(row.装置序号)
      ElMessage.success("删除成功")
      await getTableData()
    } catch (error) {
      console.error("删除失败:", error)
      ElMessage.error("删除失败")
    }
  })
}

const resetDeviceForm = () => {
  deviceFormRef.value?.clearValidate()
}

// ==================== 右击菜单 ====================
const contextMenuVisible = ref(false)
const contextMenuX = ref(0)
const contextMenuY = ref(0)
const contextMenuRow = ref<any>(null)
const contextMenuField = ref("")

// 判断是否为数字列（用于显示递增选项）
const isNumericColumn = computed(() => {
  const field = contextMenuField.value
  // 数字类型字段列表
  const numericFields = [
    "装置地址",
    "遥测数",
    "遥信数",
    "遥控数",
    "遥脉数",
    "同步时间间隔",
    "重试次数",
    "召全数据间隔",
    "召电度间隔",
    "等待数据时间",
    "最大通讯错误次数"
  ]
  return numericFields.includes(field)
})

const handleCellContextMenu = (row: any, column: any, cell: any, event: MouseEvent) => {
  event.preventDefault()
  event.stopPropagation()

  const field = column.property
  // 可编辑字段列表（排除显示用的字段）
  const editableFields = [
    "装置名称",
    "装置地址",
    "通道号1",
    "规约号",
    "点表号",
    "招收方式",
    "是否使用",
    "遥测数",
    "遥信数",
    "遥控数",
    "遥脉数",
    "同步时间间隔",
    "重试次数",
    "召全数据间隔",
    "召电度间隔",
    "等待数据时间",
    "最大通讯错误次数"
  ]

  if (!field || !editableFields.includes(field)) return

  let x = event.clientX
  let y = event.clientY

  if (x + 150 > window.innerWidth) {
    x = x - 150
  }
  if (y + 100 > window.innerHeight) {
    y = y - 100
  }

  contextMenuX.value = x
  contextMenuY.value = y
  contextMenuRow.value = row
  contextMenuField.value = field
  contextMenuVisible.value = true
}

const closeContextMenu = () => {
  contextMenuVisible.value = false
  contextMenuRow.value = null
  contextMenuField.value = ""
}

// 批量更新
const batchUpdateDevices = async (rows: any[], field: string, getNewValue: (row: any, index: number) => any) => {
  const updates = rows
    .map((row, index) => {
      const newVal = getNewValue(row, index)
      if (row[field] === newVal) return null
      row[field] = newVal

      // 如果是关联字段，更新显示名称
      if (field === "通道号1") {
        const channel = channels.value.find((c: any) => c.通道号 === newVal)
        row.通道名称 = channel?.通道名称 || "未知"
      }
      if (field === "规约号") {
        const protocol = protocols.value.find((p: any) => p.规约号 === newVal)
        row.规约名 = protocol?.规约名 || "未知"
      }
      if (field === "点表号") {
        const pointList = pointLists.value.find((p: any) => p.点表号 === newVal)
        row.点表名称 = pointList?.点表名称 || "无"
      }

      return {
        装置序号: row.装置序号,
        装置名称: row.装置名称,
        装置地址: row.装置地址,
        通道号1: row.通道号1,
        规约号: row.规约号,
        是否使用: row.是否使用,
        点表号: row.点表号,
        遥测数: row.遥测数,
        遥信数: row.遥信数,
        遥控数: row.遥控数,
        遥脉数: row.遥脉数,
        同步时间间隔: row.同步时间间隔,
        重试次数: row.重试次数,
        召全数据间隔: row.召全数据间隔,
        召电度间隔: row.召电度间隔,
        等待数据时间: row.等待数据时间,
        招收方式: row.招收方式,
        最大通讯错误次数: row.最大通讯错误次数
      }
    })
    .filter(Boolean)

  if (!updates.length) {
    ElMessage.info("无需更新")
    return 0
  }

  // 分批更新（每批20条）
  for (let i = 0; i < updates.length; i += 20) {
    const batch = updates.slice(i, i + 20)
    await Promise.all(batch.map((d) => updateDeviceApi(d)))
  }
  return updates.length
}

const handleFillDown = async () => {
  if (!contextMenuRow.value) {
    closeContextMenu()
    return
  }

  const row = contextMenuRow.value
  const field = contextMenuField.value
  const idx = tableData.value.findIndex((r) => r.装置序号 === row.装置序号)
  if (idx === -1) {
    closeContextMenu()
    return
  }

  const rows = tableData.value.slice(idx)
  const val = row[field]

  // 获取字段显示名称
  const fieldLabels: Record<string, string> = {
    装置名称: "装置名称",
    装置地址: "装置地址",
    通道号1: "所属通道",
    规约号: "规约",
    点表号: "点表",
    招收方式: "招收方式",
    是否使用: "状态",
    遥测数: "遥测数",
    遥信数: "遥信数",
    遥控数: "遥控数",
    遥脉数: "遥脉数",
    同步时间间隔: "同步时间间隔",
    重试次数: "重试次数",
    召全数据间隔: "召全数据间隔",
    召电度间隔: "召电度间隔",
    等待数据时间: "等待数据时间",
    最大通讯错误次数: "最大通讯错误次数"
  }

  const label = fieldLabels[field] || field
  const displayVal = typeof val === "string" ? val : String(val)

  try {
    await ElMessageBox.confirm(
      `确定从第 ${idx + 1} 行开始向下填充 "${label}" 为 "${displayVal}" 吗？（共 ${rows.length} 行）`,
      "同列填充",
      {
        type: "info",
        confirmButtonText: "确定",
        cancelButtonText: "取消"
      }
    )

    const count = await batchUpdateDevices(rows, field, () => val)
    if (count > 0) {
      ElMessage.success(`填充完成，更新了 ${count} 行`)
      await getTableData()
    }
  } catch (error) {
    if (error !== "cancel") {
      console.error("填充失败:", error)
      ElMessage.error("填充失败")
    }
  }
  closeContextMenu()
}

const handleFillIncrement = async () => {
  if (!contextMenuRow.value) {
    closeContextMenu()
    return
  }

  const row = contextMenuRow.value
  const field = contextMenuField.value
  const startVal = Number(row[field])

  if (isNaN(startVal)) {
    ElMessage.warning("当前列不是数字列，无法递增")
    closeContextMenu()
    return
  }

  const idx = tableData.value.findIndex((r) => r.装置序号 === row.装置序号)
  if (idx === -1) {
    closeContextMenu()
    return
  }

  const rows = tableData.value.slice(idx)

  const fieldLabels: Record<string, string> = {
    装置地址: "装置地址",
    遥测数: "遥测数",
    遥信数: "遥信数",
    遥控数: "遥控数",
    遥脉数: "遥脉数",
    同步时间间隔: "同步时间间隔",
    重试次数: "重试次数",
    召全数据间隔: "召全数据间隔",
    召电度间隔: "召电度间隔",
    等待数据时间: "等待数据时间",
    最大通讯错误次数: "最大通讯错误次数"
  }

  const label = fieldLabels[field] || field

  try {
    await ElMessageBox.confirm(
      `确定从第 ${idx + 1} 行开始向下递增 "${label}" 吗？（共 ${rows.length} 行）`,
      "同列递增",
      {
        type: "info",
        confirmButtonText: "确定",
        cancelButtonText: "取消"
      }
    )

    const count = await batchUpdateDevices(rows, field, (_, i) => startVal + i)
    if (count > 0) {
      ElMessage.success(`递增完成，更新了 ${count} 行`)
      await getTableData()
    }
  } catch (error) {
    if (error !== "cancel") {
      console.error("递增失败:", error)
      ElMessage.error("递增失败")
    }
  }
  closeContextMenu()
}

// 点击外部关闭菜单
const handleClickOutside = (e: MouseEvent) => {
  if (contextMenuVisible.value) {
    const target = e.target as HTMLElement
    if (!target.closest(".context-menu")) {
      closeContextMenu()
    }
  }
}

// 初始化
onMounted(() => {
  getTableData()
  document.addEventListener("click", handleClickOutside)
  document.addEventListener("contextmenu", (e) => {
    if (contextMenuVisible.value && !(e.target as HTMLElement).closest(".el-table")) {
      closeContextMenu()
    }
  })
})

onBeforeUnmount(() => {
  document.removeEventListener("click", handleClickOutside)
})
</script>

<style lang="scss" scoped>
.app-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
}

.search-wrapper {
  margin-bottom: 0;
  flex-shrink: 0;
  :deep(.el-card__body) {
    padding: 12px 16px 2px;
  }
}

.table-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  :deep(.el-card__body) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    padding: 12px 16px;
  }
}

.toolbar-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  flex-shrink: 0;
}

.table-wrapper {
  flex: 1;
  min-height: 0;
  width: 100%;
  overflow: hidden;

  :deep(.el-table) {
    width: 100%;
    height: 100%;
  }
}

.pager-wrapper {
  margin-top: 10px;
  display: flex;
  justify-content: flex-end;
  flex-shrink: 0;
}

.editable-cell {
  min-height: 32px;
  width: 100%;
  cursor: pointer;
  display: flex;
  align-items: center;

  span {
    width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

:deep(.el-input-number) {
  width: 100%;
}

:deep(.el-table) {
  td {
    cursor: pointer;
  }
}

.context-menu {
  position: fixed;
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  padding: 4px 0;
  min-width: 120px;
  z-index: 9999;
  border: 1px solid #e4e7ed;

  .context-menu-item {
    padding: 8px 20px;
    cursor: pointer;
    font-size: 13px;
    color: #333;
    transition: background 0.2s;
    user-select: none;

    &:hover {
      background: #f0f2f5;
    }

    &:active {
      background: #e4e8ed;
    }
  }
}
</style>
