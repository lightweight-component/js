<template>
  <div class="aj-form-html-editor">
    <ul class="toolbar">
      <li class="dorpdown">
        <i :title="i18n('toolbar.font', '字体')" class="text-icon">A</i>
        <div class="fontfamilyChoser" @click="onFontfamilyChoserClk">
          <a style="font-family: '宋体'">宋体</a>
          <a style="font-family: '黑体'">黑体</a>
          <a style="font-family: '楷体'">楷体</a>
          <a style="font-family: '隶书'">隶书</a>
          <a style="font-family: '幼圆'">幼圆</a>
          <a style="font-family: 'Microsoft YaHei'">Microsoft YaHei</a>
          <a style="font-family: Arial">Arial</a>
          <a style="font-family: 'Arial Narrow'">Arial Narrow</a>
          <a style="font-family: 'Arial Black'">Arial Black</a>
          <a style="font-family: 'Comic Sans MS'">Comic Sans MS</a>
          <a style="font-family: Courier">Courier</a>
          <a style="font-family: System">System</a>
          <a style="font-family: 'Times New Roman'">Times New Roman</a>
          <a style="font-family: Verdana">Verdana</a>
        </div>
      </li>
      <li class="dorpdown">
        <i :title="i18n('toolbar.size', '字号')" class="text-icon">H</i>
        <div class="fontsizeChoser" @click="onFontsizeChoserClk">
          <a style="font-size: xx-small; ">{{ i18n('toolbar.xxSmall', '极小') }}</a>
          <a style="font-size: x-small;  ">{{ i18n('toolbar.xSmall', '特小') }}</a>
          <a style="font-size: small;    ">{{ i18n('toolbar.small', '小') }}</a>
          <a style="font-size: medium;   ">{{ i18n('toolbar.medium', '中') }}</a>
          <a style="font-size: large;    ">{{ i18n('toolbar.large', '大') }}</a>
          <a style="font-size: x-large;  ">{{ i18n('toolbar.xLarge', '特大') }}</a>
          <a style="font-size: xx-large; line-height: 140%">{{ i18n('toolbar.xxLarge', '极大') }}</a>
        </div>
      </li>
      <li @click="onCmdClk"><i :title="i18n('menu.bold', '加粗')" class="bold text-icon">B</i></li>
      <li @click="onCmdClk"><i :title="i18n('menu.italic', '斜体')" class="italic text-icon" style="font-style:italic">I</i></li>
      <li @click="onCmdClk"><i :title="i18n('menu.underline', '下划线')" class="underline text-icon" style="text-decoration: underline;">U</i></li>
      <li @click="onCmdClk"><i :title="i18n('toolbar.left', '左对齐')"   :class="'justifyleft   '+ (isIonicons ? 'ivu-icon ivu-icon-bingo-menu-fold' : 'fontAwesome fa-align-left')"></i></li>
      <li @click="onCmdClk"><i :title="i18n('toolbar.center', '中间对齐')" :class="'justifycenter   '+ (isIonicons ? 'ivu-icon ivu-icon-md-menu' : 'fontAwesome fa-align-center')"></i></li>
      <li @click="onCmdClk"><i :title="i18n('toolbar.right', '右对齐')"   :class="'justifyright   '+ (isIonicons ? 'ivu-icon ivu-icon-bingo-menu-unfold' : 'fontAwesome fa-align-right')"></i></li>
      <li @click="onCmdClk"><i :title="i18n('toolbar.ordered', '数字编号')" :class="'insertorderedlist   '+ (isIonicons ? 'ivu-icon ivu-icon-md-list' : 'fontAwesome fa-list-ol')"></i></li>
      <li @click="onCmdClk"><i :title="i18n('toolbar.bullets', '项目编号')" :class="'insertunorderedlist '+ (isIonicons ? 'ivu-icon ivu-icon-ios-list' : 'fontAwesome fa-list-ul')"></i></li>
      <li @click="onCmdClk"><i :title="i18n('toolbar.outdent', '减少缩进')" :class="'outdent '+ (isIonicons ? 'ivu-icon ivu-icon-ios-return-left'  : 'fontAwesome fa-outdent')"></i></li>
      <li @click="onCmdClk"><i :title="i18n('toolbar.indent', '增加缩进')" :class="'indent  '+ (isIonicons ? 'ivu-icon ivu-icon-ios-return-right' : 'fontAwesome fa-indent')"></i></li>
      <li class="dorpdown">
        <i :title="i18n('toolbar.color', '字体颜色')" :class="isIonicons ? 'ivu-icon ivu-icon-md-brush' : 'fontAwesome fa-paint-brush'"></i>
        <div class="colorPicker" v-html="createColorPickerHTML()" @click="format('foreColor', ($event.target as HTMLElement).title)"></div>
      </li>
      <li class="dorpdown">
        <i :title="i18n('toolbar.background', '背景颜色')" :class="isIonicons ? 'ivu-icon ivu-icon-ios-brush-outline' : 'fontAwesome fa-pencil'"></i>
        <div class="colorPicker" v-html="createColorPickerHTML()" @click="format('backColor', ($event.target as HTMLElement).title)"></div>
      </li>
      <li @click="createLink"><i :title="i18n('toolbar.link', '增加链接')" :class="isIonicons ? 'ivu-icon ivu-icon-ios-link'  : 'fontAwesome fa-link'"></i></li>
      <li @click="isShowCode = !isShowCode"><i :title="i18n('toolbar.switch', '切换到代码')" :class="(isIonicons ? 'ivu-icon ivu-icon-md-code' : 'fontAwesome fa-code')+ ' switchMode'"></i></li>
    </ul>

    <div class="editorBody">
      <iframe :class="{hide:isShowCode}" :title="i18n('toolbar.visual', '可视化编辑')" sandbox="allow-same-origin" srcdoc="<html><body></body></html>" @load="initEditor"></iframe>
      <SourceEditor ref="code" :language="designAdapter ? 'njk' : 'html'" :class="{show:isShowCode}" :model-value="source" @update:model-value="onSourceInput" />
    </div>
  </div>
</template>

<script lang="ts" src="./HtmlEditor.ts"></script>

<style lang="less" src="./HtmlEditor.less"></style>
