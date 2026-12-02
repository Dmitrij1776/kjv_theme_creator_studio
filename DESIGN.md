---
name: KJV Theme Studio
description: Светлый редактор оформления читалки «Слово» с живым предпросмотром.
colors:
  accent: "#125f58"
  ink: "#263247"
  muted: "#45566e"
  faint: "#56667c"
  canvas: "#e8edf5"
  surface: "#edf2f8"
  field: "#dfe7f1"
  line: "#c8d3e2"
  outline: "#a7b7cb"
  selected: "#d5e5e9"
  highlight: "#f9fcff"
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
  preview: "24px"
  swatch: "9px"
spacing:
  control: "8px"
  compact-gutter: "24px"
  wide-gutter: "48px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    padding: "6px 9px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "6px 9px"
  text-field:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 12px"
  tab-selected:
    backgroundColor: "{colors.surface}"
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

Слева параметры, справа читалка с настоящим текстом и элементами навигации. Цветовое колесо напоминает физический регулятор с ободом, а экран устройства находится в углублении светлой панели.

## Colors

Глубокий бирюзовый отмечает текущую вкладку, фокус клавиатуры и успешные состояния. Мягкая заливка выделяет выбранную строку палитры. Светлые сине-серые нейтрали задают фон и уровни полей. Приглушенный красный отмечает ошибки и подтверждение сброса.

## Typography

Manrope Variable связывает заголовки, поля и подписи редактора. Размер заголовка снижается до 34 и 30 пикселей на компактных экранах. Читалка использует собственные шрифты интерфейса и текста из настроек темы.

## Layout

Широкая область ограничена 1344 пикселями. Редактор занимает две пятых рабочего пространства, читалка остается закрепленной при прокрутке. При 1120 пикселях колонки сближаются и выравниваются по весу. При 900 пикселях вкладки «Редактор» и «Предпросмотр» переключают одну колонку. При 560 пикселях колесо занимает отдельную строку.

## Elevation & Depth

Свет падает слева сверху. Парные наружные тени задают рельеф поворотного регулятора, панели предпросмотра и кнопок. Парные внутренние тени обозначают поля, треки и углубление под устройством.

## Shapes

У полей и кнопок мягкие прямоугольные углы. У плашек цвета небольшое скругление, круговые элементы обозначают базовые темы и точку выбора на цветовом круге. Рамка телефона повторяет силуэт устройства внутри прямоугольной панели.

## Components

- Вкладки и переключатель устройства используют выпуклую активную вставку на утопленной подложке.
- Цветовой круг, HEX и ползунки правят выбранный цвет. Плоские строки объединяют образец, название и значение HEX. Бирюзовая точка отмечает индивидуально измененный цвет.
- Предпросмотр содержит рамку устройства, подпись текущей сцены и показатель контраста. Сцена следует за выбранным параметром.
- Действия с файлами организованы по формату. В заголовке редактора доступна кнопка сброса, которая открывает диалог подтверждения.
