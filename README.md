# 🎮 마인크래프트 100미션 챌린지

> 1분 안에 마인크래프트 100개의 미션을 클리어하라!

## 🌐 플레이하기

GitHub Pages로 바로 플레이:  
**`https://[your-username].github.io/minecraft-mission/`**

## 🎯 게임 개요

- ⏱️ **제한시간**: 60초
- 🎯 **목표**: 100개 미션 순서대로 클리어
- 🌍 **엔진**: Three.js 기반 3D 마인크래프트 스타일

## 🕹️ 조작법

| 키 | 동작 |
|---|---|
| `WASD` | 이동 |
| `Space` | 점프 |
| `마우스` | 시점 조절 |
| `좌클릭` | 블록 파괴 / 공격 |
| `우클릭` | 블록 설치 / 상호작용 |
| `E` | 인벤토리 열기/닫기 |
| `Q` | 아이템 버리기 |
| `F` | 오프핸드 교체 |
| `1~9` | 핫바 슬롯 선택 |
| `스크롤` | 핫바 스크롤 |
| `ESC` | 마우스 잠금 해제 |

## 📋 미션 목록 (100개)

### 🛠️ [1~20] 기초 생존 및 목재 제작
1. 시작 발판 밟기
2. 문 열기
3. 방 안으로 들어가기
...

### ⛄ [21~40] 눈사람과 아이템 조작
...

### 🔘 [41~60] 버튼 콤보와 액체 다루기
...

### 🎋 [61~80] 농사와 지옥 탐험
...

### 🐑 [81~100] 구리 고렘과 최종 클리어
...

## 🚀 GitHub Pages 배포 방법

1. 이 저장소를 Fork하거나 새로 만들기
2. Settings → Pages → Source: `main` branch, `/ (root)` 선택
3. Save 클릭
4. 몇 분 후 `https://[username].github.io/[repo-name]/` 접속

## 🗂️ 파일 구조

```
├── index.html          # 메인 HTML
├── css/
│   └── style.css       # 스타일
├── js/
│   ├── items.js        # 아이템 데이터베이스
│   ├── crafting.js     # 제작 레시피
│   ├── missions.js     # 100개 미션 정의
│   ├── world.js        # 3D 월드 생성
│   ├── player.js       # 플레이어 컨트롤러
│   ├── ui.js           # HUD & UI
│   └── game.js         # 메인 게임 엔진
└── README.md
```

## ⚡ 기술 스택

- **Three.js r128** - 3D 렌더링
- **Vanilla JS** - 게임 로직
- **CSS3** - 픽셀 아트 스타일 UI
- **Google Fonts (Press Start 2P)** - 마인크래프트 폰트

---

Made with ⛏️ by Claude
