<template>
  <div class="app-container">
    <!-- 搜索栏 -->
    <el-card v-loading="loading" shadow="never" class="search-wrapper">
      <el-form :inline="true" :model="searchData">
        <el-form-item label="转发装置名称">
          <el-input v-model="searchData.deviceName" placeholder="请输入装置名称" clearable />
        </el-form-item>
        <el-form-item label="转发装置号">
          <el-input v-model="searchData.deviceId" placeholder="请输入装置号" clearable />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
          <el-button :icon="Refresh" @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 主表格 - 转发装置列表 -->
    <el-card v-loading="loading" shadow="never">
      <div class="toolbar-wrapper">
        <div>
          <span class="title-info">转发装置列表（招收方式为"转发"的装置）</span>
        </div>
        <div>
          <el-tooltip content="刷新数据">
            <el-button type="primary" :icon="RefreshRight" circle @click="getForwardDevices" />
          </el-tooltip>
        </div>
      </div>

      <div class="table-wrapper">
        <el-table :data="displayForwardDevices" border style="width: 100%; height: 65vh">
          <el-table-column type="index" label="序号" width="60" align="center" />
          <el-table-column prop="装置序号" label="装置号" width="100" align="center" />
          <el-table-column prop="装置名称" label="装置名称" min-width="200" />
          <el-table-column label="操作" width="150" align="center" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link size="small" @click="openForwardConfig(row)">配置转发</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <div class="pager-wrapper" v-if="totalForwardDevices > 0">
        <el-pagination
          background
          :page-sizes="[10, 20, 50]"
          :page-size="pageSize"
          :total="totalForwardDevices"
          :current-page="currentPage"
          layout="total, sizes, prev, pager, next"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 转发配置对话框 -->
    <el-dialog
      v-model="configDialogVisible"
      :title="`转发配置 - ${currentDevice?.装置名称} (装置号: ${currentDevice?.装置序号})`"
      width="90%"
      top="5vh"
      @closed="resetConfigDialog"
      draggable
      :modal="true"
      :lock-scroll="false"
      class="draggable-dialog config-dialog"
    >
      <el-tabs v-model="activeTab" type="border-card">
        <!-- 遥测转发 -->
        <el-tab-pane label="遥测转发" name="zfyc">
          <div class="points-toolbar">
            <div class="toolbar-left">
              <el-button type="primary" size="small" :icon="Plus" @click="openBatchAddDialog('zc')">批量添加</el-button>
              <el-button type="success" size="small" :icon="RefreshRight" @click="reorderPoints('zc')"
                >重新排序</el-button
              >
              <span class="tip-info">💡 提示：双击单元格直接编辑</span>
            </div>
            <div class="toolbar-right">
              <el-button
                type="danger"
                size="small"
                :icon="Delete"
                @click="batchDeletePoints('zc')"
                :disabled="selectedZcPoints.length === 0"
              >
                批量删除 ({{ selectedZcPoints.length }})
              </el-button>
            </div>
          </div>

          <div class="table-container">
            <el-table
              :data="paginatedZcConfigList"
              border
              @selection-change="handleZcSelectionChange"
              @cell-click="handleCellClick"
              height="500"
              ref="zcTableRef"
              :cell-style="{ padding: '0' }"
            >
              <el-table-column type="selection" width="55" align="center" />
              <el-table-column prop="转发遥测号" label="转发点号" width="100" align="center">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startCellEdit(row, '转发遥测号', 'zc')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '转发遥测号'">{{
                      row.转发遥测号
                    }}</span>
                    <el-input-number
                      v-else
                      v-model="editingCell.value"
                      :min="0"
                      size="small"
                      controls-position="right"
                      style="width: 100%"
                      @blur="saveCellEdit(row, 'zc')"
                      @keyup.enter="saveCellEdit(row, 'zc')"
                      autofocus
                    />
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="来源装置名称" label="来源装置" width="180">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startSourceDeviceEdit(row, 'zc')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '来源装置号'">{{
                      row.来源装置名称
                    }}</span>
                    <el-select
                      v-else
                      v-model="editingCell.value"
                      placeholder="选择装置"
                      filterable
                      size="small"
                      style="width: 100%"
                      @change="saveSourceDeviceEdit(row, 'zc')"
                      @blur="cancelCellEdit"
                      ref="editSelectRef"
                    >
                      <el-option
                        v-for="item in sourceDevices"
                        :key="item.装置序号"
                        :label="`[${item.装置序号}] ${item.装置名称}`"
                        :value="item.装置序号"
                      />
                    </el-select>
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="来源遥测号" label="来源点号" width="100" align="center">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startSourcePointEdit(row, 'zc')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '来源遥测号'">{{
                      row.来源遥测号
                    }}</span>
                    <el-select
                      v-else
                      v-model="editingCell.value"
                      placeholder="选择点号"
                      filterable
                      size="small"
                      style="width: 100%"
                      @change="saveSourcePointEdit(row, 'zc')"
                      @blur="cancelCellEdit"
                      :disabled="!tempSourceDeviceId"
                      ref="editSelectRef"
                    >
                      <el-option
                        v-for="point in editAvailablePoints"
                        :key="point.遥测点"
                        :label="`[${point.遥测点}] ${point.遥测名称}`"
                        :value="point.遥测点"
                      />
                    </el-select>
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="来源点名称" label="来源点名称" min-width="200">
                <template #default="{ row }">
                  <div style="height: 100%; min-height: 32px; display: flex; align-items: center">
                    {{ row.来源点名称 || "-" }}
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="转发系数" label="系数" width="200" align="center">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startCellEdit(row, '转发系数', 'zc')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '转发系数'">{{ row.转发系数 }}</span>
                    <el-input-number
                      v-else
                      v-model="editingCell.value"
                      :min="0"
                      :step="0.1"
                      size="small"
                      controls-position="right"
                      style="width: 100%"
                      @blur="saveCellEdit(row, 'zc')"
                      @keyup.enter="saveCellEdit(row, 'zc')"
                      autofocus
                    />
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="遥测等级" label="等级" width="150" align="center">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startCellEdit(row, '遥测等级', 'zc')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '遥测等级'">{{ row.遥测等级 }}</span>
                    <el-input-number
                      v-else
                      v-model="editingCell.value"
                      :min="0"
                      :max="5"
                      size="small"
                      controls-position="right"
                      style="width: 100%"
                      @blur="saveCellEdit(row, 'zc')"
                      @keyup.enter="saveCellEdit(row, 'zc')"
                      autofocus
                    />
                  </div>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="180" align="center">
                <template #default="{ $index }">
                  <div style="display: flex; gap: 4px; justify-content: center">
                    <el-button
                      type="primary"
                      link
                      size="small"
                      @click="insertBefore(getOriginalIndex($index, 'zc'), 'zc')"
                      >上方插入</el-button
                    >
                    <el-button
                      type="danger"
                      link
                      size="small"
                      @click="removePoint('zc', getOriginalIndex($index, 'zc'))"
                      >删除</el-button
                    >
                  </div>
                </template>
              </el-table-column>
            </el-table>

            <div class="pagination-wrapper" v-if="zcConfigList.length > 0">
              <el-pagination
                background
                :page-sizes="[20, 50, 100, 200]"
                :page-size="zcPageSize"
                :total="zcConfigList.length"
                :current-page="zcCurrentPage"
                layout="total, sizes, prev, pager, next"
                @size-change="
                  (s) => {
                    zcPageSize = s
                    zcCurrentPage = 1
                  }
                "
                @current-change="(p) => (zcCurrentPage = p)"
              />
            </div>
          </div>
        </el-tab-pane>

        <!-- 遥信转发 -->
        <el-tab-pane label="遥信转发" name="zfyx">
          <div class="points-toolbar">
            <div class="toolbar-left">
              <el-button type="primary" size="small" :icon="Plus" @click="openBatchAddDialog('zx')">批量添加</el-button>
              <el-button type="success" size="small" :icon="RefreshRight" @click="reorderPoints('zx')"
                >重新排序</el-button
              >
              <span class="tip-info">💡 提示：双击单元格直接编辑</span>
            </div>
            <div class="toolbar-right">
              <el-button
                type="danger"
                size="small"
                :icon="Delete"
                @click="batchDeletePoints('zx')"
                :disabled="selectedZxPoints.length === 0"
              >
                批量删除 ({{ selectedZxPoints.length }})
              </el-button>
            </div>
          </div>

          <div class="table-container">
            <el-table
              :data="paginatedZxConfigList"
              border
              @selection-change="handleZxSelectionChange"
              @cell-click="handleCellClick"
              height="500"
              :cell-style="{ padding: '0' }"
              ref="zxTableRef"
            >
              <el-table-column type="selection" width="55" align="center" />
              <el-table-column prop="转发遥信号" label="转发点号" width="100" align="center">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startCellEdit(row, '转发遥信号', 'zx')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '转发遥信号'">{{
                      row.转发遥信号
                    }}</span>
                    <el-input-number
                      v-else
                      v-model="editingCell.value"
                      :min="0"
                      size="small"
                      controls-position="right"
                      style="width: 100%"
                      @blur="saveCellEdit(row, 'zx')"
                      @keyup.enter="saveCellEdit(row, 'zx')"
                      autofocus
                    />
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="来源装置名称" label="来源装置" width="180">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startSourceDeviceEdit(row, 'zx')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '来源装置号'">{{
                      row.来源装置名称
                    }}</span>
                    <el-select
                      v-else
                      v-model="editingCell.value"
                      placeholder="选择装置"
                      filterable
                      size="small"
                      style="width: 100%"
                      @change="saveSourceDeviceEdit(row, 'zx')"
                      @blur="cancelCellEdit"
                    >
                      <el-option
                        v-for="item in sourceDevices"
                        :key="item.装置序号"
                        :label="`[${item.装置序号}] ${item.装置名称}`"
                        :value="item.装置序号"
                      />
                    </el-select>
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="来源遥信号" label="来源点号" width="100" align="center">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startSourcePointEdit(row, 'zx')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '来源遥信号'">{{
                      row.来源遥信号
                    }}</span>
                    <el-select
                      v-else
                      v-model="editingCell.value"
                      placeholder="选择点号"
                      filterable
                      size="small"
                      style="width: 100%"
                      @change="saveSourcePointEdit(row, 'zx')"
                      @blur="cancelCellEdit"
                      :disabled="!tempSourceDeviceId"
                    >
                      <el-option
                        v-for="point in editAvailablePoints"
                        :key="point.遥信点"
                        :label="`[${point.遥信点}] ${point.遥信名称}`"
                        :value="point.遥信点"
                      />
                    </el-select>
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="来源点名称" label="来源点名称" min-width="200">
                <template #default="{ row }">
                  <div style="height: 100%; min-height: 32px; display: flex; align-items: center">
                    {{ row.来源点名称 || "-" }}
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="是否取反" label="取反" width="100" align="center">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startInvertEdit(row, 'zx')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '是否取反'">
                      <el-tag :type="row.是否取反 === 1 ? 'warning' : 'info'" size="small">
                        {{ row.是否取反 === 1 ? "取反" : "正常" }}
                      </el-tag>
                    </span>
                    <el-select
                      v-else
                      v-model="editingCell.value"
                      size="small"
                      style="width: 80px"
                      @change="saveCellEdit(row, 'zx')"
                      @blur="cancelCellEdit"
                    >
                      <el-option :value="0" label="正常" />
                      <el-option :value="1" label="取反" />
                    </el-select>
                  </div>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="180" align="center">
                <template #default="{ $index }">
                  <div style="display: flex; gap: 4px; justify-content: center">
                    <el-button
                      type="primary"
                      link
                      size="small"
                      @click="insertBefore(getOriginalIndex($index, 'zx'), 'zx')"
                      >上方插入</el-button
                    >
                    <el-button
                      type="danger"
                      link
                      size="small"
                      @click="removePoint('zx', getOriginalIndex($index, 'zx'))"
                      >删除</el-button
                    >
                  </div>
                </template>
              </el-table-column>
            </el-table>

            <div class="pagination-wrapper" v-if="zxConfigList.length > 0">
              <el-pagination
                background
                :page-sizes="[20, 50, 100, 200]"
                :page-size="zxPageSize"
                :total="zxConfigList.length"
                :current-page="zxCurrentPage"
                layout="total, sizes, prev, pager, next"
                @size-change="
                  (s) => {
                    zxPageSize = s
                    zxCurrentPage = 1
                  }
                "
                @current-change="(p) => (zxCurrentPage = p)"
              />
            </div>
          </div>
        </el-tab-pane>

        <!-- 电度转发 -->
        <el-tab-pane label="电度转发" name="zfdd">
          <div class="points-toolbar">
            <div class="toolbar-left">
              <el-button type="primary" size="small" :icon="Plus" @click="openBatchAddDialog('zd')">批量添加</el-button>
              <el-button type="success" size="small" :icon="RefreshRight" @click="reorderPoints('zd')"
                >重新排序</el-button
              >
              <span class="tip-info">💡 提示：双击单元格直接编辑</span>
            </div>
            <div class="toolbar-right">
              <el-button
                type="danger"
                size="small"
                :icon="Delete"
                @click="batchDeletePoints('zd')"
                :disabled="selectedZdPoints.length === 0"
              >
                批量删除 ({{ selectedZdPoints.length }})
              </el-button>
            </div>
          </div>

          <div class="table-container">
            <el-table
              :data="paginatedZdConfigList"
              border
              @selection-change="handleZdSelectionChange"
              @cell-click="handleCellClick"
              height="500"
              :cell-style="{ padding: '0' }"
              ref="zdTableRef"
            >
              <el-table-column type="selection" width="55" align="center" />
              <el-table-column prop="转发电度号" label="转发点号" width="100" align="center">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startCellEdit(row, '转发电度号', 'zd')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '转发电度号'">{{
                      row.转发电度号
                    }}</span>
                    <el-input-number
                      v-else
                      v-model="editingCell.value"
                      :min="0"
                      size="small"
                      controls-position="right"
                      style="width: 100%"
                      @blur="saveCellEdit(row, 'zd')"
                      @keyup.enter="saveCellEdit(row, 'zd')"
                      autofocus
                    />
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="来源装置名称" label="来源装置" width="180">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startSourceDeviceEdit(row, 'zd')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '来源装置号'">{{
                      row.来源装置名称
                    }}</span>
                    <el-select
                      v-else
                      v-model="editingCell.value"
                      placeholder="选择装置"
                      filterable
                      size="small"
                      style="width: 100%"
                      @change="saveSourceDeviceEdit(row, 'zd')"
                      @blur="cancelCellEdit"
                    >
                      <el-option
                        v-for="item in sourceDevices"
                        :key="item.装置序号"
                        :label="`[${item.装置序号}] ${item.装置名称}`"
                        :value="item.装置序号"
                      />
                    </el-select>
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="来源电度号" label="来源点号" width="100" align="center">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startSourcePointEdit(row, 'zd')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '来源电度号'">{{
                      row.来源电度号
                    }}</span>
                    <el-select
                      v-else
                      v-model="editingCell.value"
                      placeholder="选择点号"
                      filterable
                      size="small"
                      style="width: 100%"
                      @change="saveSourcePointEdit(row, 'zd')"
                      @blur="cancelCellEdit"
                      :disabled="!tempSourceDeviceId"
                    >
                      <el-option
                        v-for="point in editAvailablePoints"
                        :key="point.电度点"
                        :label="`[${point.电度点}] ${point.电度名称}`"
                        :value="point.电度点"
                      />
                    </el-select>
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="来源点名称" label="来源点名称" min-width="200">
                <template #default="{ row }">
                  <div style="height: 100%; min-height: 32px; display: flex; align-items: center">
                    {{ row.来源点名称 || "-" }}
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="转发系数" label="系数" width="200" align="center">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startCellEdit(row, '转发系数', 'zd')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '转发系数'">{{ row.转发系数 }}</span>
                    <el-input-number
                      v-else
                      v-model="editingCell.value"
                      :min="0"
                      :step="0.1"
                      size="small"
                      controls-position="right"
                      style="width: 100%"
                      @blur="saveCellEdit(row, 'zd')"
                      @keyup.enter="saveCellEdit(row, 'zd')"
                      autofocus
                    />
                  </div>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="180" align="center">
                <template #default="{ $index }">
                  <div style="display: flex; gap: 4px; justify-content: center">
                    <el-button
                      type="primary"
                      link
                      size="small"
                      @click="insertBefore(getOriginalIndex($index, 'zd'), 'zd')"
                      >上方插入</el-button
                    >
                    <el-button
                      type="danger"
                      link
                      size="small"
                      @click="removePoint('zd', getOriginalIndex($index, 'zd'))"
                      >删除</el-button
                    >
                  </div>
                </template>
              </el-table-column>
            </el-table>

            <div class="pagination-wrapper" v-if="zdConfigList.length > 0">
              <el-pagination
                background
                :page-sizes="[20, 50, 100, 200]"
                :page-size="zdPageSize"
                :total="zdConfigList.length"
                :current-page="zdCurrentPage"
                layout="total, sizes, prev, pager, next"
                @size-change="
                  (s) => {
                    zdPageSize = s
                    zdCurrentPage = 1
                  }
                "
                @current-change="(p) => (zdCurrentPage = p)"
              />
            </div>
          </div>
        </el-tab-pane>

        <!-- 遥控转发 -->
        <el-tab-pane label="遥控转发" name="zfyk">
          <div class="points-toolbar">
            <div class="toolbar-left">
              <el-button type="primary" size="small" :icon="Plus" @click="openBatchAddDialog('zk')">批量添加</el-button>
              <el-button type="success" size="small" :icon="RefreshRight" @click="reorderPoints('zk')"
                >重新排序</el-button
              >
              <span class="tip-info">💡 提示：双击单元格直接编辑</span>
            </div>
            <div class="toolbar-right">
              <el-button
                type="danger"
                size="small"
                :icon="Delete"
                @click="batchDeletePoints('zk')"
                :disabled="selectedZkPoints.length === 0"
              >
                批量删除 ({{ selectedZkPoints.length }})
              </el-button>
            </div>
          </div>

          <div class="table-container">
            <el-table
              :data="paginatedZkConfigList"
              border
              @selection-change="handleZkSelectionChange"
              @cell-click="handleCellClick"
              height="500"
              :cell-style="{ padding: '0' }"
              ref="zkTableRef"
            >
              <el-table-column type="selection" width="55" align="center" />
              <el-table-column prop="转发遥控号" label="转发点号" width="100" align="center">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startCellEdit(row, '转发遥控号', 'zk')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '转发遥控号'">{{
                      row.转发遥控号
                    }}</span>
                    <el-input-number
                      v-else
                      v-model="editingCell.value"
                      :min="0"
                      size="small"
                      controls-position="right"
                      style="width: 100%"
                      @blur="saveCellEdit(row, 'zk')"
                      @keyup.enter="saveCellEdit(row, 'zk')"
                      autofocus
                    />
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="来源装置名称" label="来源装置" width="180">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startSourceDeviceEdit(row, 'zk')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '来源装置号'">{{
                      row.来源装置名称
                    }}</span>
                    <el-select
                      v-else
                      v-model="editingCell.value"
                      placeholder="选择装置"
                      filterable
                      size="small"
                      style="width: 100%"
                      @change="saveSourceDeviceEdit(row, 'zk')"
                      @blur="cancelCellEdit"
                    >
                      <el-option
                        v-for="item in sourceDevices"
                        :key="item.装置序号"
                        :label="`[${item.装置序号}] ${item.装置名称}`"
                        :value="item.装置序号"
                      />
                    </el-select>
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="来源遥控号" label="来源点号" width="100" align="center">
                <template #default="{ row }">
                  <div
                    @dblclick.stop="startSourcePointEdit(row, 'zk')"
                    style="
                      height: 100%;
                      min-height: 32px;
                      width: 100%;
                      cursor: pointer;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                    "
                  >
                    <span v-if="editingCell.row !== row || editingCell.field !== '来源遥控号'">{{
                      row.来源遥控号
                    }}</span>
                    <el-select
                      v-else
                      v-model="editingCell.value"
                      placeholder="选择点号"
                      filterable
                      size="small"
                      style="width: 100%"
                      @change="saveSourcePointEdit(row, 'zk')"
                      @blur="cancelCellEdit"
                      :disabled="!tempSourceDeviceId"
                    >
                      <el-option
                        v-for="point in editAvailablePoints"
                        :key="point.遥控点"
                        :label="`[${point.遥控点}] ${point.遥控名称}`"
                        :value="point.遥控点"
                      />
                    </el-select>
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="来源点名称" label="来源点名称" min-width="200">
                <template #default="{ row }">
                  <div style="height: 100%; min-height: 32px; display: flex; align-items: center">
                    {{ row.来源点名称 || "-" }}
                  </div>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="180" align="center">
                <template #default="{ $index }">
                  <div style="display: flex; gap: 4px; justify-content: center">
                    <el-button
                      type="primary"
                      link
                      size="small"
                      @click="insertBefore(getOriginalIndex($index, 'zk'), 'zk')"
                      >上方插入</el-button
                    >
                    <el-button
                      type="danger"
                      link
                      size="small"
                      @click="removePoint('zk', getOriginalIndex($index, 'zk'))"
                      >删除</el-button
                    >
                  </div>
                </template>
              </el-table-column>
            </el-table>

            <div class="pagination-wrapper" v-if="zkConfigList.length > 0">
              <el-pagination
                background
                :page-sizes="[20, 50, 100, 200]"
                :page-size="zkPageSize"
                :total="zkConfigList.length"
                :current-page="zkCurrentPage"
                layout="total, sizes, prev, pager, next"
                @size-change="
                  (s) => {
                    zkPageSize = s
                    zkCurrentPage = 1
                  }
                "
                @current-change="(p) => (zkCurrentPage = p)"
              />
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>

      <template #footer>
        <el-button @click="configDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="validateAndSave" :loading="saveLoading">校验并保存</el-button>
      </template>
    </el-dialog>

    <!-- 批量添加点对话框 -->
    <el-dialog
      v-model="batchAddDialogVisible"
      :title="`批量添加${pointTypeName}转发`"
      width="900px"
      draggable
      :modal="true"
      :lock-scroll="false"
    >
      <el-form label-width="120px">
        <el-form-item label="选择来源装置">
          <el-select
            v-model="selectedSourceDevice"
            placeholder="请选择采集/监听装置"
            filterable
            style="width: 100%"
            @change="onBatchSourceDeviceChange"
            :loading="batchLoading"
          >
            <el-option
              v-for="item in sourceDevices"
              :key="item.装置序号"
              :label="`[${item.装置序号}] ${item.装置名称}`"
              :value="item.装置序号"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="系数设置" v-if="currentPointType === 'zc' || currentPointType === 'zd'">
          <el-radio-group v-model="useSourceFactor">
            <el-radio :label="false">统一设置为 1</el-radio>
            <el-radio :label="true">使用测点原始系数</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>

      <div v-if="selectedSourceDevice" class="batch-points-section" v-loading="batchLoading">
        <div class="batch-toolbar">
          <el-button type="primary" size="small" @click="selectAllPoints">全选</el-button>
          <el-button type="danger" size="small" @click="clearAllPoints">清空</el-button>
          <span class="selected-count">已选择 {{ selectedPointsList.length }} 个点</span>
          <span class="tip-info">转发点号将从 {{ nextForwardPointStart }} 开始自动递增</span>
        </div>

        <div class="checkbox-group-container">
          <div
            v-for="point in availablePointsList"
            :key="point.pointId"
            class="checkbox-item"
            @click="togglePointSelection(point)"
          >
            <el-checkbox :model-value="isPointSelected(point.pointId)" @click.stop />
            <span class="point-id">[{{ point.pointId }}]</span>
            <span class="point-name">{{ point.name || "-" }}</span>
            <span class="point-unit" v-if="point.unit">{{ point.unit }}</span>
            <span
              class="point-factor"
              v-if="(currentPointType === 'zc' || currentPointType === 'zd') && point.factor !== undefined"
            >
              系数: {{ point.factor }}
            </span>
          </div>
        </div>
      </div>

      <template #footer>
        <el-button @click="batchAddDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          @click="confirmBatchAdd"
          :disabled="selectedPointsList.length === 0"
          :loading="batchAddLoading"
        >
          确认添加 ({{ selectedPointsList.length }} 个点)
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted, computed, nextTick } from "vue"
import { ElMessage, ElMessageBox, type TableInstance } from "element-plus"
import { Search, Refresh, RefreshRight, Plus, Delete } from "@element-plus/icons-vue"
import { getAllDeviceFromDB, getForwardConfigApi, saveForwardConfigApi, getAllPointsByTableIdApi } from "@/api/pskxDB"

const loading = ref(false)
const saveLoading = ref(false)
const batchAddLoading = ref(false)
const batchLoading = ref(false)

// 搜索条件
const searchData = reactive({
  deviceName: "",
  deviceId: ""
})

// 分页
const currentPage = ref(1)
const pageSize = ref(20)
const totalForwardDevices = ref(0)

// 转发装置列表
const allForwardDevices = ref<any[]>([])
const allDevices = ref<any[]>([])

const displayForwardDevices = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return allForwardDevices.value.slice(start, start + pageSize.value)
})

// 来源装置列表（采集/监听）
const sourceDevices = ref<any[]>([])

// 来源装置的点表数据缓存
const sourcePointsCache = ref<Map<number, any>>(new Map())
const pointNameCache = ref<Map<string, string>>(new Map())

// 表格引用
const zcTableRef = ref<TableInstance>()
const zxTableRef = ref<TableInstance>()
const zdTableRef = ref<TableInstance>()
const zkTableRef = ref<TableInstance>()

// 转发配置对话框
const configDialogVisible = ref(false)
const currentDevice = ref<any>(null)
const activeTab = ref("zfyc")

// 各类型转发配置列表
const zcConfigList = ref<any[]>([])
const zxConfigList = ref<any[]>([])
const zdConfigList = ref<any[]>([])
const zkConfigList = ref<any[]>([])

// 分页相关
const zcCurrentPage = ref(1)
const zcPageSize = ref(100)
const zxCurrentPage = ref(1)
const zxPageSize = ref(100)
const zdCurrentPage = ref(1)
const zdPageSize = ref(100)
const zkCurrentPage = ref(1)
const zkPageSize = ref(100)

// 分页后的数据
const paginatedZcConfigList = computed(() => {
  const start = (zcCurrentPage.value - 1) * zcPageSize.value
  return zcConfigList.value.slice(start, start + zcPageSize.value)
})
const paginatedZxConfigList = computed(() => {
  const start = (zxCurrentPage.value - 1) * zxPageSize.value
  return zxConfigList.value.slice(start, start + zxPageSize.value)
})
const paginatedZdConfigList = computed(() => {
  const start = (zdCurrentPage.value - 1) * zdPageSize.value
  return zdConfigList.value.slice(start, start + zdPageSize.value)
})
const paginatedZkConfigList = computed(() => {
  const start = (zkCurrentPage.value - 1) * zkPageSize.value
  return zkConfigList.value.slice(start, start + zkPageSize.value)
})

// 选中的点
const selectedZcPoints = ref<any[]>([])
const selectedZxPoints = ref<any[]>([])
const selectedZdPoints = ref<any[]>([])
const selectedZkPoints = ref<any[]>([])

// 单元格编辑相关
const editingCell = ref({
  row: null as any,
  field: "",
  value: null as any,
  type: ""
})
const editSelectRef = ref<any>(null)
const tempSourceDeviceId = ref<number | null>(null)
const editAvailablePoints = ref<any[]>([])

// 批量添加对话框
const batchAddDialogVisible = ref(false)
const currentPointType = ref("")
const useSourceFactor = ref(false)
const pointTypeName = computed(() => {
  const map: any = { zc: "遥测", zx: "遥信", zd: "电度", zk: "遥控" }
  return map[currentPointType.value] || ""
})

const selectedSourceDevice = ref<number | null>(null)
const availablePointsList = ref<any[]>([])
const selectedPointsList = ref<any[]>([])

// 下一个可用的转发点号起始值（从0开始）
const nextForwardPointStart = computed(() => {
  let maxPoint = -1
  if (currentPointType.value === "zc") {
    maxPoint = Math.max(-1, ...zcConfigList.value.map((item) => (item.转发遥测号 !== undefined ? item.转发遥测号 : -1)))
  } else if (currentPointType.value === "zx") {
    maxPoint = Math.max(-1, ...zxConfigList.value.map((item) => (item.转发遥信号 !== undefined ? item.转发遥信号 : -1)))
  } else if (currentPointType.value === "zd") {
    maxPoint = Math.max(-1, ...zdConfigList.value.map((item) => (item.转发电度号 !== undefined ? item.转发电度号 : -1)))
  } else {
    maxPoint = Math.max(-1, ...zkConfigList.value.map((item) => (item.转发遥控号 !== undefined ? item.转发遥控号 : -1)))
  }
  return maxPoint + 1
})

// 获取原始索引
const getOriginalIndex = (pageIndex: number, type: string) => {
  if (type === "zc") {
    return (zcCurrentPage.value - 1) * zcPageSize.value + pageIndex
  } else if (type === "zx") {
    return (zxCurrentPage.value - 1) * zxPageSize.value + pageIndex
  } else if (type === "zd") {
    return (zdCurrentPage.value - 1) * zdPageSize.value + pageIndex
  } else {
    return (zkCurrentPage.value - 1) * zkPageSize.value + pageIndex
  }
}

// 处理选中变化
const handleZcSelectionChange = (val: any[]) => {
  selectedZcPoints.value = val
}
const handleZxSelectionChange = (val: any[]) => {
  selectedZxPoints.value = val
}
const handleZdSelectionChange = (val: any[]) => {
  selectedZdPoints.value = val
}
const handleZkSelectionChange = (val: any[]) => {
  selectedZkPoints.value = val
}

// 表格单元格点击 - 实现点单元格即可选中复选框（统一处理）
const handleCellClick = (row: any, column: any, cell: any, event: MouseEvent) => {
  if (column.type === "selection") {
    const target = event.target as HTMLElement
    const isCheckbox =
      target.classList.contains("el-checkbox__inner") || target.classList.contains("el-checkbox__input")
    if (!isCheckbox) {
      let tableRef = null
      if (activeTab.value === "zfyc") tableRef = zcTableRef.value
      else if (activeTab.value === "zfyx") tableRef = zxTableRef.value
      else if (activeTab.value === "zfdd") tableRef = zdTableRef.value
      else tableRef = zkTableRef.value

      if (tableRef) {
        tableRef.toggleRowSelection(row, undefined)
      }
    }
  }
}

// 获取转发装置列表
const getForwardDevices = async () => {
  loading.value = true
  try {
    const res = await getAllDeviceFromDB()
    if (res.code === 0) {
      allDevices.value = res.data || []
      let devices = allDevices.value.filter((d) => d.招收方式 === 2)

      if (searchData.deviceName) {
        devices = devices.filter((d) => d.装置名称?.includes(searchData.deviceName))
      }
      if (searchData.deviceId) {
        devices = devices.filter((d) => String(d.装置序号).includes(searchData.deviceId))
      }

      allForwardDevices.value = devices
      totalForwardDevices.value = devices.length
      sourceDevices.value = allDevices.value.filter((d) => d.招收方式 === 0 || d.招收方式 === 1)
    }
  } catch (error) {
    console.error("获取装置列表失败:", error)
    ElMessage.error("获取装置列表失败")
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
  getForwardDevices()
}

const resetSearch = () => {
  searchData.deviceName = ""
  searchData.deviceId = ""
  handleSearch()
}

const handleSizeChange = (size: number) => {
  pageSize.value = size
  currentPage.value = 1
}

const handleCurrentChange = (page: number) => {
  currentPage.value = page
}

// 获取装置的点表数据
const fetchDevicePoints = async (deviceId: number) => {
  if (sourcePointsCache.value.has(deviceId)) {
    return sourcePointsCache.value.get(deviceId)
  }

  batchLoading.value = true
  try {
    const device = allDevices.value.find((d) => d.装置序号 === deviceId)
    if (!device) {
      sourcePointsCache.value.set(deviceId, { yc: [], yx: [], yd: [], yk: [] })
      return sourcePointsCache.value.get(deviceId)
    }

    const ycCount = device.遥测数 || 0
    const yxCount = device.遥信数 || 0
    const ydCount = device.遥脉数 || 0
    const ykCount = device.遥控数 || 0

    let ycList: any[] = []
    let yxList: any[] = []
    let ydList: any[] = []
    let ykList: any[] = []

    if (device.点表号 && device.点表号 !== "-1") {
      try {
        const res = await getAllPointsByTableIdApi(device.点表号)
        if (res.code === 0) {
          ycList = res.ycList || []
          yxList = res.yxList || []
          ydList = res.ydList || []
          ykList = res.ykList || []
        }
      } catch (e) {
        console.error("获取点表数据失败:", e)
      }
    }

    const fillPoints = (
      list: any[],
      count: number,
      pointKey: string,
      nameKey: string,
      factorKey?: string,
      unitKey?: string
    ) => {
      const result = [...list]
      for (let i = result.length; i < count; i++) {
        result.push({
          [pointKey]: i,
          [nameKey]: "-",
          [factorKey]: 1,
          [unitKey]: ""
        })
      }
      return result
    }

    const points = {
      yc: fillPoints(ycList, ycCount, "遥测点", "遥测名称", "遥测系数", "遥测单位"),
      yx: fillPoints(yxList, yxCount, "遥信点", "遥信名称"),
      yd: fillPoints(ydList, ydCount, "电度点", "电度名称", "电度系数", "电度单位"),
      yk: fillPoints(ykList, ykCount, "遥控点", "遥控名称")
    }

    sourcePointsCache.value.set(deviceId, points)
    return points
  } catch (error) {
    console.error("获取点表数据失败:", error)
    return { yc: [], yx: [], yd: [], yk: [] }
  } finally {
    batchLoading.value = false
  }
}

// 获取点名称（带缓存）
const getPointName = async (deviceId: number, pointId: number, pointType: string) => {
  if (!deviceId || pointId === undefined || pointId === null) return "-"

  const cacheKey = `${deviceId}_${pointType}_${pointId}`
  if (pointNameCache.value.has(cacheKey)) {
    return pointNameCache.value.get(cacheKey) || "-"
  }

  const points = await fetchDevicePoints(deviceId)
  let pointList = []
  let pointIdField = ""
  let pointNameField = ""

  if (pointType === "yc") {
    pointList = points.yc || []
    pointIdField = "遥测点"
    pointNameField = "遥测名称"
  } else if (pointType === "yx") {
    pointList = points.yx || []
    pointIdField = "遥信点"
    pointNameField = "遥信名称"
  } else if (pointType === "yd") {
    pointList = points.yd || []
    pointIdField = "电度点"
    pointNameField = "电度名称"
  } else {
    pointList = points.yk || []
    pointIdField = "遥控点"
    pointNameField = "遥控名称"
  }

  const point = pointList.find((p: any) => p[pointIdField] === pointId)
  const name = point ? point[pointNameField] || "-" : "-"

  pointNameCache.value.set(cacheKey, name)
  return name
}

// 打开转发配置对话框
const openForwardConfig = async (device: any) => {
  resetConfigDialog()

  currentDevice.value = device
  configDialogVisible.value = true
  saveLoading.value = true

  try {
    const [zcRes, zxRes, zdRes, zkRes] = await Promise.all([
      getForwardConfigApi("zfyc", device.装置序号),
      getForwardConfigApi("zfyx", device.装置序号),
      getForwardConfigApi("zfdd", device.装置序号),
      getForwardConfigApi("zfyk", device.装置序号)
    ])

    if (zcRes.code === 0) {
      zcConfigList.value = (zcRes.data || []).map((item: any) => ({
        ...item,
        来源装置名称: allDevices.value.find((d) => d.装置序号 === item.来源装置号)?.装置名称 || "",
        来源点名称: ""
      }))
    }

    if (zxRes.code === 0) {
      zxConfigList.value = (zxRes.data || []).map((item: any) => ({
        ...item,
        来源装置名称: allDevices.value.find((d) => d.装置序号 === item.来源装置号)?.装置名称 || "",
        是否取反: item.是否取反 || 0,
        来源点名称: ""
      }))
    }

    if (zdRes.code === 0) {
      zdConfigList.value = (zdRes.data || []).map((item: any) => ({
        ...item,
        来源装置名称: allDevices.value.find((d) => d.装置序号 === item.来源装置号)?.装置名称 || "",
        来源点名称: ""
      }))
    }

    if (zkRes.code === 0) {
      zkConfigList.value = (zkRes.data || []).map((item: any) => ({
        ...item,
        来源装置名称: allDevices.value.find((d) => d.装置序号 === item.来源装置号)?.装置名称 || "",
        来源点名称: ""
      }))
    }

    // 收集需要查询的点名称
    const needQueryList: Array<{ deviceId: number; pointId: number; type: string; config: any }> = []

    for (const item of zcConfigList.value) {
      if (item.来源装置号 && item.来源遥测号 !== undefined && item.来源遥测号 !== null) {
        needQueryList.push({ deviceId: item.来源装置号, pointId: item.来源遥测号, type: "yc", config: item })
      }
    }
    for (const item of zxConfigList.value) {
      if (item.来源装置号 && item.来源遥信号 !== undefined && item.来源遥信号 !== null) {
        needQueryList.push({ deviceId: item.来源装置号, pointId: item.来源遥信号, type: "yx", config: item })
      }
    }
    for (const item of zdConfigList.value) {
      if (item.来源装置号 && item.来源电度号 !== undefined && item.来源电度号 !== null) {
        needQueryList.push({ deviceId: item.来源装置号, pointId: item.来源电度号, type: "yd", config: item })
      }
    }
    for (const item of zkConfigList.value) {
      if (item.来源装置号 && item.来源遥控号 !== undefined && item.来源遥控号 !== null) {
        needQueryList.push({ deviceId: item.来源装置号, pointId: item.来源遥控号, type: "yk", config: item })
      }
    }

    const deviceIds = [...new Set(needQueryList.map((item) => item.deviceId))]
    await Promise.all(deviceIds.map(async (deviceId) => await fetchDevicePoints(deviceId)))

    for (const item of needQueryList) {
      const points = sourcePointsCache.value.get(item.deviceId)
      if (points) {
        let pointList = []
        let pointIdField = ""
        let pointNameField = ""

        if (item.type === "yc") {
          pointList = points.yc || []
          pointIdField = "遥测点"
          pointNameField = "遥测名称"
        } else if (item.type === "yx") {
          pointList = points.yx || []
          pointIdField = "遥信点"
          pointNameField = "遥信名称"
        } else if (item.type === "yd") {
          pointList = points.yd || []
          pointIdField = "电度点"
          pointNameField = "电度名称"
        } else {
          pointList = points.yk || []
          pointIdField = "遥控点"
          pointNameField = "遥控名称"
        }

        const point = pointList.find((p: any) => p[pointIdField] === item.pointId)
        if (point) {
          item.config.来源点名称 = point[pointNameField] || "-"
        } else {
          item.config.来源点名称 = "-"
        }
      }
    }
  } catch (error) {
    console.error("获取转发配置失败:", error)
    ElMessage.error("获取转发配置失败")
  } finally {
    saveLoading.value = false
  }
}

// 重置配置对话框
const resetConfigDialog = () => {
  zcConfigList.value = []
  zxConfigList.value = []
  zdConfigList.value = []
  zkConfigList.value = []
  selectedZcPoints.value = []
  selectedZxPoints.value = []
  selectedZdPoints.value = []
  selectedZkPoints.value = []
  activeTab.value = "zfyc"
  currentDevice.value = null
  zcCurrentPage.value = 1
  zxCurrentPage.value = 1
  zdCurrentPage.value = 1
  zkCurrentPage.value = 1
  cancelCellEdit()
  sourcePointsCache.value.clear()
  pointNameCache.value.clear()
}

// ==================== 单元格编辑功能 ====================
const startCellEdit = (row: any, field: string, type: string) => {
  cancelCellEdit()
  editingCell.value = { row, field, value: row[field], type }
  nextTick(() => {
    const input = document.querySelector(".el-input-number input") as HTMLInputElement
    if (input) input.focus()
  })
}

const startSourceDeviceEdit = async (row: any, type: string) => {
  cancelCellEdit()
  editingCell.value = { row, field: "来源装置号", value: row.来源装置号, type }
  await nextTick()
  if (editSelectRef.value) editSelectRef.value.focus()
}

const startSourcePointEdit = async (row: any, type: string) => {
  cancelCellEdit()
  const deviceId = row.来源装置号
  if (!deviceId) {
    ElMessage.warning("请先选择来源装置")
    return
  }

  tempSourceDeviceId.value = deviceId
  const points = await fetchDevicePoints(deviceId)
  const typeMap: any = { zc: "yc", zx: "yx", zd: "yd", zk: "yk" }
  editAvailablePoints.value = points[typeMap[type]] || []

  let field = ""
  if (type === "zc") field = "来源遥测号"
  else if (type === "zx") field = "来源遥信号"
  else if (type === "zd") field = "来源电度号"
  else field = "来源遥控号"

  editingCell.value = { row, field, value: row[field], type }
  await nextTick()
  if (editSelectRef.value) editSelectRef.value.focus()
}

const startInvertEdit = (row: any, type: string) => {
  cancelCellEdit()
  editingCell.value = {
    row,
    field: "是否取反",
    value: row.是否取反,
    type
  }
}

const saveCellEdit = (row: any, type: string) => {
  const field = editingCell.value.field
  const newValue = editingCell.value.value

  if (field === "转发遥测号" || field === "转发遥信号" || field === "转发电度号" || field === "转发遥控号") {
    const list = getConfigList(type)
    const isDuplicate = list.some((item: any) => item !== row && item[field] === newValue)
    if (isDuplicate) {
      ElMessage.warning("转发点号不能重复")
      cancelCellEdit()
      return
    }
  }

  row[field] = newValue
  cancelCellEdit()
}

const saveSourceDeviceEdit = async (row: any, type: string) => {
  const newDeviceId = editingCell.value.value
  const newDevice = sourceDevices.value.find((d) => d.装置序号 === newDeviceId)

  row.来源装置号 = newDeviceId
  row.来源装置名称 = newDevice?.装置名称 || ""

  if (type === "zc") {
    row.来源遥测号 = null
    row.来源点名称 = ""
  } else if (type === "zx") {
    row.来源遥信号 = null
    row.来源点名称 = ""
  } else if (type === "zd") {
    row.来源电度号 = null
    row.来源点名称 = ""
  } else {
    row.来源遥控号 = null
    row.来源点名称 = ""
  }
  cancelCellEdit()
}

const saveSourcePointEdit = async (row: any, type: string) => {
  const newPointId = editingCell.value.value

  if (type === "zc") row.来源遥测号 = newPointId
  else if (type === "zx") row.来源遥信号 = newPointId
  else if (type === "zd") row.来源电度号 = newPointId
  else row.来源遥控号 = newPointId

  if (row.来源装置号 && newPointId !== undefined && newPointId !== null) {
    let pointType = ""
    if (type === "zc") pointType = "yc"
    else if (type === "zx") pointType = "yx"
    else if (type === "zd") pointType = "yd"
    else pointType = "yk"
    row.来源点名称 = await getPointName(row.来源装置号, newPointId, pointType)
  }
  cancelCellEdit()
}

const cancelCellEdit = () => {
  editingCell.value = { row: null, field: "", value: null, type: "" }
  tempSourceDeviceId.value = null
  editAvailablePoints.value = []
}

const getConfigList = (type: string) => {
  if (type === "zc") return zcConfigList.value
  if (type === "zx") return zxConfigList.value
  if (type === "zd") return zdConfigList.value
  return zkConfigList.value
}

// ==================== 插入功能 ====================
const insertBefore = (index: number, type: string) => {
  const newRow: any = { 来源装置号: null, 来源装置名称: "", 来源点名称: "" }
  if (type === "zc") {
    newRow.转发遥测号 = 0
    newRow.来源遥测号 = null
    newRow.转发系数 = 1
    newRow.遥测等级 = 0
    zcConfigList.value.splice(index, 0, newRow)
  } else if (type === "zx") {
    newRow.转发遥信号 = 0
    newRow.来源遥信号 = null
    newRow.是否取反 = 0
    zxConfigList.value.splice(index, 0, newRow)
  } else if (type === "zd") {
    newRow.转发电度号 = 0
    newRow.来源电度号 = null
    newRow.转发系数 = 1
    zdConfigList.value.splice(index, 0, newRow)
  } else {
    newRow.转发遥控号 = 0
    newRow.来源遥控号 = null
    zkConfigList.value.splice(index, 0, newRow)
  }
  ElMessage.success("已插入空行，请编辑后保存")
}

// ==================== 重新排序功能 ====================
const reorderPoints = (type: string) => {
  const list = getConfigList(type)
  list.forEach((item: any, idx: number) => {
    if (type === "zc") item.转发遥测号 = idx
    else if (type === "zx") item.转发遥信号 = idx
    else if (type === "zd") item.转发电度号 = idx
    else item.转发遥控号 = idx
  })
  ElMessage.success("已重新排序，从0开始连续递增")
}

// 删除点
const removePoint = (type: string, index: number) => {
  getConfigList(type).splice(index, 1)
}

// 批量删除
const batchDeletePoints = (type: string) => {
  let selected: any[] = []
  let list: any[]
  if (type === "zc") {
    selected = selectedZcPoints.value
    list = zcConfigList.value
    selectedZcPoints.value = []
  } else if (type === "zx") {
    selected = selectedZxPoints.value
    list = zxConfigList.value
    selectedZxPoints.value = []
  } else if (type === "zd") {
    selected = selectedZdPoints.value
    list = zdConfigList.value
    selectedZdPoints.value = []
  } else {
    selected = selectedZkPoints.value
    list = zkConfigList.value
    selectedZkPoints.value = []
  }

  const sorted = [...selected].sort((a, b) => b - a)
  sorted.forEach((i) => list.splice(i, 1))
  ElMessage.success(`已删除 ${selected.length} 条配置`)
}

// ==================== 校验和保存 ====================
const validateAndSave = async () => {
  const errors: string[] = []

  const validateList = (
    list: any[],
    getForward: (item: any) => any,
    getDevice: (item: any) => any,
    getPoint: (item: any) => any,
    name: string,
    hasFactor: boolean
  ) => {
    list.forEach((item, i) => {
      const fp = getForward(item)
      const dev = getDevice(item)
      const pt = getPoint(item)
      if (fp === undefined || fp === null) errors.push(`${name}第${i + 1}行：转发点号不能为空`)
      else if (!dev) errors.push(`${name}第${i + 1}行：来源装置不能为空`)
      else if (pt === undefined || pt === null) errors.push(`${name}第${i + 1}行：来源点号不能为空`)
      else if (hasFactor && (item.转发系数 === undefined || item.转发系数 === null))
        errors.push(`${name}第${i + 1}行：系数不能为空`)
    })
  }

  validateList(
    zcConfigList.value,
    (i: any) => i.转发遥测号,
    (i: any) => i.来源装置号,
    (i: any) => i.来源遥测号,
    "遥测转发",
    true
  )
  validateList(
    zxConfigList.value,
    (i: any) => i.转发遥信号,
    (i: any) => i.来源装置号,
    (i: any) => i.来源遥信号,
    "遥信转发",
    false
  )
  validateList(
    zdConfigList.value,
    (i: any) => i.转发电度号,
    (i: any) => i.来源装置号,
    (i: any) => i.来源电度号,
    "电度转发",
    true
  )
  validateList(
    zkConfigList.value,
    (i: any) => i.转发遥控号,
    (i: any) => i.来源装置号,
    (i: any) => i.来源遥控号,
    "遥控转发",
    false
  )

  const checkUnique = (list: any[], getPoint: (item: any) => any, name: string) => {
    const points = new Map()
    list.forEach((item, i) => {
      const p = getPoint(item)
      if (p !== undefined && p !== null) {
        if (points.has(p)) errors.push(`${name}：转发点号 ${p} 重复（第${points.get(p)}行和第${i + 1}行）`)
        else points.set(p, i + 1)
      }
    })
  }

  checkUnique(zcConfigList.value, (i: any) => i.转发遥测号, "遥测转发")
  checkUnique(zxConfigList.value, (i: any) => i.转发遥信号, "遥信转发")
  checkUnique(zdConfigList.value, (i: any) => i.转发电度号, "电度转发")
  checkUnique(zkConfigList.value, (i: any) => i.转发遥控号, "遥控转发")

  if (errors.length > 0) {
    ElMessageBox.alert(errors.join("\n"), "数据校验失败", { confirmButtonText: "确定", type: "error" })
    return
  }
  await saveAllConfig()
}

const saveAllConfig = async () => {
  saveLoading.value = true
  try {
    const buildSaveList = (list: any[], type: string) =>
      list.map((item) => {
        const base: any = { srcDeviceId: item.来源装置号 }
        if (type === "zc") {
          base.转发遥测号 = item.转发遥测号
          base.来源遥测号 = item.来源遥测号
          base.factor = item.转发系数
          base.level = item.遥测等级
        } else if (type === "zx") {
          base.转发遥信号 = item.转发遥信号
          base.来源遥信号 = item.来源遥信号
          base.invert = item.是否取反
        } else if (type === "zd") {
          base.转发电度号 = item.转发电度号
          base.来源电度号 = item.来源电度号
          base.factor = item.转发系数
        } else {
          base.转发遥控号 = item.转发遥控号
          base.来源遥控号 = item.来源遥控号
        }
        return base
      })

    const results = await Promise.all([
      saveForwardConfigApi("zfyc", currentDevice.value.装置序号, buildSaveList(zcConfigList.value, "zc")),
      saveForwardConfigApi("zfyx", currentDevice.value.装置序号, buildSaveList(zxConfigList.value, "zx")),
      saveForwardConfigApi("zfdd", currentDevice.value.装置序号, buildSaveList(zdConfigList.value, "zd")),
      saveForwardConfigApi("zfyk", currentDevice.value.装置序号, buildSaveList(zkConfigList.value, "zk"))
    ])

    if (results.some((r) => r.code !== 0)) {
      ElMessage.error("部分配置保存失败")
    } else {
      ElMessage.success("所有转发配置保存成功")
      configDialogVisible.value = false
    }
  } finally {
    saveLoading.value = false
  }
}

// ==================== 批量添加 - 修复版 ====================
const openBatchAddDialog = (type: string) => {
  currentPointType.value = type
  useSourceFactor.value = false
  selectedSourceDevice.value = null
  availablePointsList.value = []
  selectedPointsList.value = []
  batchAddDialogVisible.value = true
}

const onBatchSourceDeviceChange = async () => {
  if (!selectedSourceDevice.value) return

  const points = await fetchDevicePoints(selectedSourceDevice.value)
  const typeMap: any = { zc: "yc", zx: "yx", zd: "yd", zk: "yk" }
  const pointList = points[typeMap[currentPointType.value]] || []

  // 获取已配置的 (来源装置号, 来源点号) 组合 - 只针对当前选中的来源装置
  const existingPointIds = new Set()
  const configList = getConfigList(currentPointType.value)

  configList.forEach((item: any) => {
    // 只有当来源装置号等于当前选中的装置时，才记录点号
    if (item.来源装置号 === selectedSourceDevice.value) {
      let pointId
      if (currentPointType.value === "zc") pointId = item.来源遥测号
      else if (currentPointType.value === "zx") pointId = item.来源遥信号
      else if (currentPointType.value === "zd") pointId = item.来源电度号
      else pointId = item.来源遥控号
      if (pointId !== undefined && pointId !== null) {
        existingPointIds.add(pointId)
      }
    }
  })

  // 过滤掉当前装置已经配置的点号
  availablePointsList.value = pointList
    .filter((p: any) => {
      let pointId
      if (currentPointType.value === "zc") pointId = p.遥测点
      else if (currentPointType.value === "zx") pointId = p.遥信点
      else if (currentPointType.value === "zd") pointId = p.电度点
      else pointId = p.遥控点
      return !existingPointIds.has(pointId)
    })
    .map((p: any) => {
      if (currentPointType.value === "zc")
        return {
          pointId: p.遥测点,
          name: p.遥测名称 || "-",
          unit: p.遥测单位 || "",
          factor: p.遥测系数 || 1
        }
      if (currentPointType.value === "zx")
        return {
          pointId: p.遥信点,
          name: p.遥信名称 || "-",
          unit: "",
          factor: 1
        }
      if (currentPointType.value === "zd")
        return {
          pointId: p.电度点,
          name: p.电度名称 || "-",
          unit: p.电度单位 || "",
          factor: p.电度系数 || 1
        }
      return {
        pointId: p.遥控点,
        name: p.遥控名称 || "-",
        unit: "",
        factor: 1
      }
    })

  // 清空之前的选中
  selectedPointsList.value = []
  pointsTableRef.value?.clearSelection()
}

const isPointSelected = (pointId: number) => selectedPointsList.value.some((p) => p.pointId === pointId)

const togglePointSelection = (point: any) => {
  const index = selectedPointsList.value.findIndex((p) => p.pointId === point.pointId)
  if (index === -1) {
    let factor = 1
    if ((currentPointType.value === "zc" || currentPointType.value === "zd") && useSourceFactor.value)
      factor = point.factor
    selectedPointsList.value.push({
      pointId: point.pointId,
      name: point.name,
      unit: point.unit,
      factor,
      forwardPoint: nextForwardPointStart.value + selectedPointsList.value.length
    })
  } else {
    selectedPointsList.value.splice(index, 1)
    for (let i = index; i < selectedPointsList.value.length; i++) {
      selectedPointsList.value[i].forwardPoint = nextForwardPointStart.value + i
    }
  }
}

const selectAllPoints = () => {
  selectedPointsList.value = []
  availablePointsList.value.forEach((point, idx) => {
    let factor = 1
    if ((currentPointType.value === "zc" || currentPointType.value === "zd") && useSourceFactor.value)
      factor = point.factor
    selectedPointsList.value.push({
      pointId: point.pointId,
      name: point.name,
      unit: point.unit,
      factor,
      forwardPoint: nextForwardPointStart.value + idx
    })
  })
}

const clearAllPoints = () => {
  selectedPointsList.value = []
}

const confirmBatchAdd = () => {
  const sourceDevice = sourceDevices.value.find((d) => d.装置序号 === selectedSourceDevice.value)
  const targetList = getConfigList(currentPointType.value)

  for (const point of selectedPointsList.value) {
    const newConfig: any = {
      来源装置号: selectedSourceDevice.value,
      来源装置名称: sourceDevice?.装置名称 || "",
      来源点名称: point.name
    }
    if (currentPointType.value === "zc") {
      newConfig.转发遥测号 = point.forwardPoint
      newConfig.来源遥测号 = point.pointId
      newConfig.转发系数 = point.factor
      newConfig.遥测等级 = 0
    } else if (currentPointType.value === "zx") {
      newConfig.转发遥信号 = point.forwardPoint
      newConfig.来源遥信号 = point.pointId
      newConfig.是否取反 = 0
    } else if (currentPointType.value === "zd") {
      newConfig.转发电度号 = point.forwardPoint
      newConfig.来源电度号 = point.pointId
      newConfig.转发系数 = point.factor
    } else {
      newConfig.转发遥控号 = point.forwardPoint
      newConfig.来源遥控号 = point.pointId
    }
    targetList.push(newConfig)
  }

  ElMessage.success(`成功添加 ${selectedPointsList.value.length} 个点，请点击保存按钮生效`)
  batchAddDialogVisible.value = false
}

onMounted(() => {
  getForwardDevices()
})
</script>

<style lang="scss" scoped>
.search-wrapper {
  margin-bottom: 20px;
  :deep(.el-card__body) {
    padding-bottom: 2px;
  }
}
.toolbar-wrapper {
  display: flex;
  justify-content: space-between;
  margin-bottom: 20px;
}
.table-wrapper {
  width: 100%;
  overflow-x: auto;
  :deep(.el-table) {
    width: 100%;
  }
}
.pager-wrapper {
  margin-top: 15px;
  display: flex;
  justify-content: flex-end;
}

.points-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  .toolbar-left {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .toolbar-right {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .tip-info {
    color: #909399;
    font-size: 12px;
    margin-left: 8px;
  }
}
.title-info {
  font-size: 14px;
  font-weight: 500;
  color: #409eff;
}

.table-container .pagination-wrapper {
  margin-top: 15px;
  display: flex;
  justify-content: flex-end;
}

.batch-points-section {
  margin-top: 20px;
}
.batch-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 15px;
  .selected-count {
    margin-left: auto;
    color: #409eff;
    font-size: 14px;
  }
  .tip-info {
    color: #909399;
    font-size: 12px;
  }
}
.checkbox-group-container {
  max-height: 400px;
  overflow-y: auto;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 8px 0;
}
.checkbox-item {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  cursor: pointer;
  transition: background-color 0.2s;
  border-bottom: 1px solid #f0f0f0;
  // &:hover {
  //   background-color: rgb(47, 3, 110);
  // }
  .point-id {
    width: 80px;
    margin-left: 8px;
    font-weight: 500;
    color: #409eff;
  }
  .point-name {
    flex: 1;
    margin-left: 16px;
  }
  .point-unit {
    width: 60px;
    margin-left: 8px;
    color: #909399;
    font-size: 12px;
  }
  .point-factor {
    width: 80px;
    margin-left: 8px;
    color: #67c23a;
    font-size: 12px;
  }
}

:deep(.el-tabs--border-card) {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  .el-tabs__content {
    padding: 15px;
  }
}
:deep(.el-table) td {
  cursor: pointer;
}
</style>
