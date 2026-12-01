---
name: KJV Theme Studio
description: Светлый редактор оформления читалки «Слово» с живым предпросмотром.
colors:
  accent: "#006849"
  ink: "#171a18"
  muted: "#505753"
  faint: "#67706a"
  canvas: "#f8f9f8"
  surface: "#ffffff"
  field: "#eef0ee"
  line: "#dce1dd"
  outline: "#c3cdc6"
  selected: "#e2eee7"
  danger: "#a02b26"
typography:
  display:
    fontFamily: "'Manrope Variable', system-ui, sans-serif"
    fontSize: "52px"
    fontWeight: 650
    lineHeight: 1.08
    letterSpacing: "-.04em"
  body:
    fontFamily: "'Manrope Variable', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Manrope Variable', system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 650
rounded:
  control: "12px"
  device: "16px"
  preview: "20px"
  swatch: "9px"
spacing:
  control: "8px"
  compact-gutter: "24px"
  wide-gutter: "48px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "6px 9px"
  button-secondary:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "6px 9px"
  text-field:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 12px"
  tab-selected:
    textColor: "{colors.accent}"
  palette-row-selected:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.ink}"
    padding: "4px 8px"
  preview-panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.preview}"
---

# Design System — KJV Theme Studio

## Overview

**Creative North Star: "Мастерская тем читалки"**

Светлая рабочая область даёт цветам темы и наборной странице говорить за себя. Слева параметры, справа читалка с настоящим текстом и элементами навигации. Устройство выделено мягким светом и тенью в духе ColorOS 16.

## Colors

Глубокий зелёный отмечает текущую вкладку, фокус клавиатуры и успешные состояния. Мягкая зелёная заливка выделяет выбранную строку палитры. Белый и серо-зелёные нейтрали задают фон и уровни полей. Приглушённый красный отмечает ошибки студии. Палитра темы применяется к читалке и её образцам.

## Typography

Manrope Variable связывает заголовки, поля и подписи редактора. Размер заголовка снижается до 34 и 30 пикселей на компактных экранах. Читалка использует собственные шрифты интерфейса и текста из настроек темы.

## Layout

Широкая область ограничена 1344 пикселями. Редактор занимает две пятых рабочего пространства, читалка остаётся закреплённой при прокрутке. При 1120 пикселях колонки сближаются и выравниваются по весу. При 900 пикселях вкладки «Редактор» и «Предпросмотр» переключают одну колонку. При 560 пикселях поля и подписи становятся компактнее.

## Elevation & Depth

Тонкие разделители и смена тона задают уровни редактора. Светлая кромка, рассеянная тень и лёгкий градиент подложки приподнимают устройство внутри панели предпросмотра.

## Shapes

У полей и кнопок мягкие прямоугольные углы. У плашек цвета небольшое скругление, круговые элементы обозначают базовые темы и точку выбора на цветовом круге. Рамка телефона повторяет силуэт устройства внутри прямоугольной панели.

## Components

- Вкладки редактора используют нижнюю линию выбора, а переключатель устройства — белую вставку внутри нейтральной подложки.
- В палитре цветовой круг, HEX и ползунки правят выбранный цвет. Плоские строки объединяют образец, название и значение HEX. Зелёная точка отмечает индивидуально изменённый цвет.
- Белая панель предпросмотра содержит рамку устройства, подпись текущей сцены и показатель контраста. Сцена следует за выбранным параметром.
- Действия с файлами организованы по формату. Кнопки используют нейтральную заливку или тёмный фон в зависимости от приоритета.
