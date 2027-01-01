/**
 * Demo data: a fictional resume + job description, so anyone can try the
 * full flow (upload → job → generate → preview) without a real resume.
 * All names, companies and numbers are made up.
 */

export const DEMO_RESUME_FILE_NAME = '示例简历-张小明.txt';

export const DEMO_RESUME_TEXT = `张小明
13800000000 | zhangxiaoming@example.com | 北京

教育背景
示例大学 本科 计算机科学与技术 2021.09-2025.06
主修课程：数据结构、操作系统、计算机网络、数据库原理
GPA 3.6/4.0，连续两年获得校级二等奖学金

实习经历
示例科技有限公司 前端开发实习生 2024.06-2024.09
负责公司官网首页重构，使用 React + TypeScript 将页面拆分为 12 个可复用组件，首屏加载时间从 3.2s 降至 1.4s
参与内部管理后台开发，实现表格分页、筛选与权限控制，覆盖 6 个业务模块
配合后端联调接口 20 余个，修复线上样式与兼容问题 30 余处

项目经验
校园二手交易平台 前端负责人 2024.03-2024.06
独立开发商品发布、搜索、聊天三个核心页面，使用 React + Zustand 管理全局状态
实现图片懒加载与虚拟列表，列表页渲染 500 条数据时滚动帧率保持 55fps 以上
项目获得校级互联网+创新创业大赛二等奖，注册用户 1200+

个人博客系统 独立开发 2023.10-2023.12
使用 Next.js + Markdown 实现文章发布与渲染，支持代码高亮与目录自动生成
部署至 Vercel，Lighthouse 性能评分 95 分

专业技能
JavaScript、TypeScript、React、Vue、HTML、CSS
Node.js、Express、MySQL、Git、Vite、Tailwind CSS

自我评价
学习能力强，能快速掌握新技术并落地到项目中；注重代码质量与用户体验，乐于分享，经常在技术社区输出学习笔记。`;

export const DEMO_POSITION = '前端开发工程师';
export const DEMO_COMPANY = '星河科技';

export const DEMO_JOB_TEXT = `前端开发工程师（北京）- 星河科技

岗位职责：
1. 负责公司核心产品 Web 端的开发与维护，使用 React + TypeScript 技术栈
2. 与产品、设计、后端协作，高质量还原设计稿，保障页面性能与用户体验
3. 参与前端工程化建设，包括组件库沉淀、构建优化与代码规范落地
4. 跟进线上问题，定位并修复性能瓶颈与兼容性问题

任职要求：
1. 本科及以上学历，计算机相关专业，1 年以上前端开发经验
2. 熟练掌握 JavaScript / TypeScript、HTML、CSS，熟悉 React 及其生态（Hooks、状态管理）
3. 熟悉前端工程化工具（Vite / Webpack），了解性能优化手段（懒加载、缓存、代码分割）
4. 有良好的沟通能力与责任心，能独立负责模块开发
5. 加分项：有 Next.js / Node.js 经验，了解服务端渲染；有开源项目或技术博客`;
