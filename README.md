# 🐾 PawPaths (开源版)

一个基于 React + Gemini AI + PeerJS 的治愈系联机宠物放置小游戏。

## 🌟 项目亮点
- **AI 驱动事件**：利用 Google Gemini API 生成个性化的宠物互动和随机事件。
- **去中心化联机**：基于 PeerJS 实现 P2P 联机，支持公共广场（多重宇宙分片）和私密房间。
- **强制睡眠机制**：深度的放置玩法，宠物需要合理的作息管理。
- **多端适配**：响应式设计，完美适配移动端和桌面浏览器。

## 🛠️ 技术栈
- **前端**: React 19, Tailwind CSS
- **AI**: Google Generative AI (Gemini 2.5 Flash)
- **网络**: PeerJS (WebRTC), BroadcastChannel API
- **图标**: Lucide React

## 🚀 快速开始
1. **获取 API Key**: 前往 [Google AI Studio](https://aistudio.google.com/) 获取免费的 Gemini API Key。
2. **配置环境**: 将 API Key 设置为环境变量 `API_KEY`。
3. **运行**: 在支持 ES Modules 的环境中打开 `index.html` 即可。

## 🎨 如何贡献
如果你想添加新宠物：
1. 在 `config_pets_standard.js` 中定义新的宠物属性。
2. 在 `petData.tsx` 中关联 Lucide 图标。
3. 提交 Pull Request!

## 📜 许可协议
本项目采用 [MIT License](LICENSE) 协议开源。
