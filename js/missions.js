// ── 100 MISSIONS ──
// Each mission: { id, text, category, checkFn: (gameState) => boolean, setupFn: optional, hint }

const MISSIONS = [
  // === [1-20] 기초 생존 및 목재 제작 ===
  {
    id: 1, text: '시작 발판 밟기',
    hint: '스폰 지점의 압력판 위로 이동하세요',
    check: (s) => s.flags.pressurePlateStood,
  },
  {
    id: 2, text: '문 열기',
    hint: '근처 문에 우클릭하세요',
    check: (s) => s.flags.doorOpened,
  },
  {
    id: 3, text: '방 안으로 들어가기',
    hint: '열린 문을 통해 방 안으로 들어가세요',
    check: (s) => s.flags.enteredRoom,
  },
  {
    id: 4, text: '다시 밖으로 나가기',
    hint: '방에서 다시 밖으로 나오세요',
    check: (s) => s.flags.exitedRoom,
  },
  {
    id: 5, text: '작업대 제작하기',
    hint: '나무 판자 4개로 작업대를 제작하세요 (E키)',
    check: (s) => s.inventory.has('crafting_table'),
  },
  {
    id: 6, text: '에메랄드 블록 위에 작업대 설치하기',
    hint: '에메랄드 블록 위에 작업대를 우클릭으로 설치하세요',
    check: (s) => s.flags.craftingTablePlaced,
  },
  {
    id: 7, text: '잔디 블록에 묘목 심기',
    hint: '묘목을 들고 잔디 블록에 우클릭하세요',
    check: (s) => s.flags.saplingPlanted,
  },
  {
    id: 8, text: '나무를 빠르게 자라게 하기',
    hint: '뼛가루(bone meal)를 묘목에 우클릭하세요',
    check: (s) => s.flags.treeGrown,
  },
  {
    id: 9, text: '나무 캐기',
    hint: '원목 블록을 6개 이상 캐세요',
    check: (s) => (s.mined['wood_log'] || 0) >= 6,
  },
  {
    id: 10, text: '참나무 버튼 제작',
    hint: '나무 판자 1개로 버튼을 제작하세요',
    check: (s) => s.inventory.has('button_oak'),
  },
  {
    id: 11, text: '압력판 제작',
    hint: '나무 판자 2개로 압력판을 제작하세요',
    check: (s) => s.inventory.has('pressure_plate'),
  },
  {
    id: 12, text: '참나무 반블록 제작',
    hint: '나무 판자 3개로 반블록을 제작하세요',
    check: (s) => s.inventory.has('slab_oak'),
  },
  {
    id: 13, text: '참나무 보트 제작',
    hint: '나무 판자 5개로 보트를 제작하세요',
    check: (s) => s.inventory.has('boat'),
  },
  {
    id: 14, text: '남은 목재를 모두 막대기로 만들기',
    hint: '나무 판자 2개 → 막대기 4개',
    check: (s) => s.flags.allWoodToSticks,
  },
  {
    id: 15, text: '뒤돌아서 버튼 누르기',
    hint: '뒤쪽 벽에 있는 버튼을 찾아 누르세요',
    check: (s) => s.flags.backButtonPressed,
  },
  {
    id: 16, text: '상자에서 금 블록 꺼내기',
    hint: '근처 상자를 우클릭해서 금 블록을 꺼내세요',
    check: (s) => s.inventory.has('gold_block'),
  },
  {
    id: 17, text: '에메랄드 블록 위에 금 블록 설치하기',
    hint: '에메랄드 블록 위에 금 블록을 우클릭으로 설치하세요',
    check: (s) => s.flags.goldBlockPlaced,
  },
  {
    id: 18, text: '설치한 블록 위로 올라가기',
    hint: '방금 설치한 금 블록 위로 점프해서 올라가세요',
    check: (s) => s.flags.climbedGoldBlock,
  },
  {
    id: 19, text: '다시 내려오기',
    hint: '금 블록에서 아래로 내려오세요',
    check: (s) => s.flags.descendedFromBlock,
  },
  {
    id: 20, text: '주변의 눈 모두 캐기',
    hint: '주변에 있는 모든 눈 블록/눈 층을 캐세요',
    check: (s) => s.flags.allSnowMined,
  },

  // === [21-40] 눈사람과 아이템 조작 ===
  {
    id: 21, text: '눈사람 몸체 만들기',
    hint: '눈 블록 2개를 수직으로 쌓으세요',
    check: (s) => s.flags.snowmanBodyMade,
  },
  {
    id: 22, text: '호박 머리 씌워 눈사람 완성하기',
    hint: '눈 블록 위에 조각 호박을 설치하세요',
    check: (s) => s.flags.snowmanComplete,
  },
  {
    id: 23, text: '눈을 다시 캐기',
    hint: '눈사람을 파괴해서 눈 블록을 회수하세요',
    check: (s) => (s.mined['snow_block'] || 0) >= 1,
  },
  {
    id: 24, text: '눈덩이 모두 던지기',
    hint: '눈덩이를 모두 우클릭으로 던지세요',
    check: (s) => s.flags.allSnowballsThrown,
  },
  {
    id: 25, text: '레버 당기기',
    hint: '근처 레버를 우클릭으로 당기세요',
    check: (s) => s.flags.leverPulled,
  },
  {
    id: 26, text: '발사기에서 아이템 전부 빼내기',
    hint: '발사기를 우클릭해서 모든 아이템을 꺼내세요',
    check: (s) => s.flags.dispenserEmptied,
  },
  {
    id: 27, text: '다이아몬드 먹기',
    hint: '다이아몬드를 들고 우클릭으로 먹으세요',
    check: (s) => s.flags.diamondEaten,
  },
  {
    id: 28, text: '아이템 액자에 넣기',
    hint: '아이템을 들고 아이템 액자에 우클릭하세요',
    check: (s) => s.flags.itemInFrame,
  },
  {
    id: 29, text: '액자 속 아이템 한 바퀴 돌리기',
    hint: '아이템 액자에 우클릭을 8번 해서 한 바퀴 돌리세요',
    check: (s) => (s.flags.frameRotations || 0) >= 8,
  },
  {
    id: 30, text: '아이템 다시 빼기',
    hint: '아이템 액자를 우클릭해서 아이템을 회수하세요',
    check: (s) => s.flags.itemRemovedFromFrame,
  },
  {
    id: 31, text: '아이템 다시 먹기',
    hint: '아이템을 우클릭으로 다시 먹으세요',
    check: (s) => s.flags.itemEatenAgain,
  },
  {
    id: 32, text: '호퍼에 아이템 넣기',
    hint: '아이템을 들고 호퍼에 우클릭하세요',
    check: (s) => s.flags.hopperFilled,
  },
  {
    id: 33, text: '왼쪽 레버 당기기',
    hint: '왼쪽에 있는 레버를 우클릭으로 당기세요',
    check: (s) => s.flags.leftLeverPulled,
  },
  {
    id: 34, text: '레드스톤 가루 잇기',
    hint: '레드스톤 가루를 배치해서 회로를 연결하세요',
    check: (s) => s.flags.redstoneConnected,
  },
  {
    id: 35, text: '레드스톤 중계기로 회로 잇기',
    hint: '중계기를 배치해서 신호를 연장하세요',
    check: (s) => s.flags.repeaterPlaced,
  },
  {
    id: 36, text: '중계기 딜레이 최대로 올리기',
    hint: '중계기를 우클릭해서 딜레이를 4칸으로 올리세요',
    check: (s) => s.flags.repeaterMaxDelay,
  },
  {
    id: 37, text: 'TNT 설치하기',
    hint: 'TNT 블록을 적절한 위치에 설치하세요',
    check: (s) => s.flags.tntPlaced,
  },
  {
    id: 38, text: '설정된 블록 부수고 다시 설치하기',
    hint: '표시된 블록을 부수고 같은 자리에 다시 설치하세요',
    check: (s) => s.flags.blockReinstalled,
  },
  {
    id: 39, text: 'TNT 모두 점화하기',
    hint: '부싯돌과 강철로 TNT에 우클릭하세요',
    check: (s) => s.flags.tntIgnited,
  },
  {
    id: 40, text: '일반 버튼 누르기',
    hint: '돌 버튼을 찾아 클릭하세요',
    check: (s) => s.flags.stoneButtonPressed,
  },

  // === [41-60] 버튼 콤보와 액체 다루기 ===
  {
    id: 41, text: '두 개의 버튼 동시에 누르기',
    hint: '빠르게 두 버튼을 연속으로 누르세요',
    check: (s) => s.flags.twoButtonsPressed,
  },
  {
    id: 42, text: '돌 버튼 7회 연속 누르기',
    hint: '돌 버튼을 7번 이상 빠르게 누르세요',
    check: (s) => (s.flags.stoneButtonCount || 0) >= 7,
  },
  {
    id: 43, text: '아이템 먹기',
    hint: '음식 아이템을 우클릭으로 먹으세요',
    check: (s) => s.flags.foodEaten,
  },
  {
    id: 44, text: '아이템을 반대 손에 들기',
    hint: 'F키로 아이템을 오프핸드로 이동하세요',
    check: (s) => s.flags.offhandUsed,
  },
  {
    id: 45, text: '아이템을 머리에 쓰기',
    hint: '투구를 인벤토리에서 머리 슬롯으로 이동하세요',
    check: (s) => s.armor.head !== null,
  },
  {
    id: 46, text: '아이템 다시 버리기',
    hint: 'Q키로 아이템을 바닥에 버리세요',
    check: (s) => s.flags.itemDropped,
  },
  {
    id: 47, text: '물이 흐르게 조작하기',
    hint: '물통을 적절한 위치에 부어서 물을 흐르게 하세요',
    check: (s) => s.flags.waterFlowing,
  },
  {
    id: 48, text: '유리병에 물 담기',
    hint: '유리병을 들고 물 블록에 우클릭하세요',
    check: (s) => s.inventory.has('water_bottle'),
  },
  {
    id: 49, text: '가마솥에 물 채우기',
    hint: '물통을 들고 가마솥에 우클릭하세요',
    check: (s) => s.flags.cauldronFilled,
  },
  {
    id: 50, text: '가마솥에서 다시 물병에 물 담기',
    hint: '유리병을 들고 채워진 가마솥에 우클릭하세요',
    check: (s) => s.flags.bottleFilledFromCauldron,
  },
  {
    id: 51, text: '괭이로 땅 경작하기',
    hint: '괭이를 들고 잔디나 흙에 우클릭하세요',
    check: (s) => s.flags.farmlandCreated,
  },
  {
    id: 52, text: '씨앗 심기',
    hint: '밀 씨앗을 경작지에 우클릭으로 심으세요',
    check: (s) => s.flags.seedsPlanted,
  },
  {
    id: 53, text: '심은 씨앗 다시 캐기',
    hint: '씨앗을 다시 좌클릭으로 캐세요',
    check: (s) => s.flags.seedsHarvested,
  },
  {
    id: 54, text: '가운데 에메랄드 블록 밟기',
    hint: '중앙에 있는 에메랄드 블록 위로 이동하세요',
    check: (s) => s.flags.centerEmeraldStood,
  },

  // === [61-80] 농사와 지옥 탐험 ===
  {
    id: 55, text: '에메랄드 위에서 점프하기',
    hint: '에메랄드 블록 위에서 스페이스바로 점프하세요',
    check: (s) => s.flags.jumpedOnEmerald,
  },
  {
    id: 56, text: '대나무 심기',
    hint: '대나무를 흙이나 모래에 우클릭으로 심으세요',
    check: (s) => s.flags.bambooPlanted,
  },
  {
    id: 57, text: '대나무를 천장까지 자라게 하기',
    hint: '뼛가루를 대나무에 여러 번 사용하세요',
    check: (s) => s.flags.bambooGrown,
  },
  {
    id: 58, text: '자란 대나무 모두 캐기',
    hint: '대나무 줄기를 모두 캐세요',
    check: (s) => s.flags.bambooHarvested,
  },
  {
    id: 59, text: '블록을 위로 최대로 쌓기',
    hint: '블록을 발 아래에 설치하면서 위로 최대 높이까지 쌓으세요',
    check: (s) => s.flags.pillarBuilt,
  },
  {
    id: 60, text: '쌓은 블록 전부 부수기',
    hint: '쌓은 블록들을 모두 파괴하세요',
    check: (s) => s.flags.pillarDestroyed,
  },
  {
    id: 61, text: '네더 포탈 완성시키기',
    hint: '흑요석으로 포탈 프레임을 만들고 부싯돌로 점화하세요',
    check: (s) => s.flags.netherPortalLit,
  },
  {
    id: 62, text: '철문 열고 들어가기',
    hint: '버튼이나 레버로 철문을 열고 들어가세요',
    check: (s) => s.flags.ironDoorEntered,
  },
  {
    id: 63, text: '뒤쪽에 있는 금 캐기',
    hint: '네더 또는 지하에 있는 금 광석을 캐세요',
    check: (s) => (s.mined['gold_ore'] || 0) >= 1 || s.inventory.has('gold_ingot'),
  },
  {
    id: 64, text: '금 갑옷 세트 제작하기',
    hint: '금 주괴로 금 투구, 흉갑, 각반, 부츠를 모두 제작하세요',
    check: (s) => s.inventory.has('gold_helmet') && s.inventory.has('gold_chestplate') && s.inventory.has('gold_leggings') && s.inventory.has('gold_boots'),
  },
  {
    id: 65, text: '금 갑옷 모두 입기',
    hint: '인벤토리에서 금 갑옷을 모든 슬롯에 장착하세요',
    check: (s) => s.armor.head && s.armor.head.startsWith('gold') && s.armor.chest && s.armor.chest.startsWith('gold'),
  },
  {
    id: 66, text: '남은 금 모두 버리기(피글린 거래)',
    hint: '금 주괴나 금 아이템을 모두 Q키로 버리세요',
    check: (s) => s.flags.goldTraded,
  },
  {
    id: 67, text: '주크박스 설치하기',
    hint: '주크박스를 제작하고 원하는 위치에 설치하세요',
    check: (s) => s.flags.jukeboxPlaced,
  },
  {
    id: 68, text: '발광석 캐기',
    hint: '발광석 블록을 캐세요',
    check: (s) => (s.mined['glowstone'] || 0) >= 1,
  },
  {
    id: 69, text: '발광석 다시 설치하기',
    hint: '캔 발광석을 다시 원하는 위치에 설치하세요',
    check: (s) => s.flags.glowstonePlaced,
  },
  {
    id: 70, text: '엔더맨 죽이기',
    hint: '엔더맨을 공격해서 처치하세요',
    check: (s) => (s.killed['enderman'] || 0) >= 1,
  },
  {
    id: 71, text: '블레이즈 죽이기',
    hint: '블레이즈를 공격해서 처치하세요',
    check: (s) => (s.killed['blaze'] || 0) >= 1,
  },
  {
    id: 72, text: '엔더의 눈 제작하기',
    hint: '엔더 진주 + 블레이즈 가루로 엔더의 눈을 제작하세요',
    check: (s) => s.inventory.has('eye_of_ender'),
  },
  {
    id: 73, text: '엔더 포탈 완성하기',
    hint: '엔더 포탈 틀에 엔더의 눈을 모두 끼워 완성하세요',
    check: (s) => s.flags.endPortalComplete,
  },
  {
    id: 74, text: '엔더 월드로 들어가기',
    hint: '완성된 엔더 포탈로 이동하세요',
    check: (s) => s.flags.enteredEnd,
  },

  // === [81-100] 구리 고렘과 최종 클리어 ===
  {
    id: 75, text: '레버 당기기',
    hint: '새로운 레버를 찾아서 당기세요',
    check: (s) => s.flags.endLeverPulled,
  },
  {
    id: 76, text: '상자에서 아이템 꺼내기',
    hint: '상자를 열어서 아이템을 꺼내세요',
    check: (s) => s.flags.endChestOpened,
  },
  {
    id: 77, text: '구리 고렘 아이템 꺼내기',
    hint: '구리 고렘 재료(구리 블록, 조각 호박)를 모으세요',
    check: (s) => s.inventory.has('copper_block') && s.inventory.has('carved_pumpkin'),
  },
  {
    id: 78, text: '구리 블록 설치하기',
    hint: '구리 블록을 T자 모양으로 2개 설치하세요',
    check: (s) => s.flags.copperBlocksPlaced,
  },
  {
    id: 79, text: '구리 고렘 완성하기',
    hint: '구리 블록 위에 조각 호박을 설치하세요',
    check: (s) => s.flags.copperGolemMade,
  },
  {
    id: 80, text: '구리 고렘 한 대 때리기',
    hint: '구리 고렘에게 좌클릭으로 공격하세요',
    check: (s) => s.flags.copperGolemHit,
  },
  {
    id: 81, text: '상자 꺼내기',
    hint: '상자 블록을 캐서 인벤토리에 넣으세요',
    check: (s) => s.inventory.has('chest'),
  },
  {
    id: 82, text: '양에게 끈 묶기',
    hint: '끈을 들고 양에게 우클릭하세요',
    check: (s) => s.flags.sheepLeashed,
  },
  {
    id: 83, text: '양털 깎기',
    hint: '가위를 들고 양에게 우클릭하세요',
    check: (s) => s.flags.sheepSheared,
  },
  {
    id: 84, text: '양 죽이기',
    hint: '양을 공격해서 처치하세요',
    check: (s) => (s.killed['sheep'] || 0) >= 1,
  },
  {
    id: 85, text: '집 안으로 들어가기',
    hint: '집 문을 열고 안으로 들어가세요',
    check: (s) => s.flags.enteredHouse,
  },
  {
    id: 86, text: '침대 설치하기',
    hint: '집 안에 침대를 설치하세요',
    check: (s) => s.flags.bedPlaced,
  },
  {
    id: 87, text: '침대에서 잠자기',
    hint: '침대에 우클릭해서 잠자세요',
    check: (s) => s.flags.sleptInBed,
  },
  {
    id: 88, text: '집 다시 부수기',
    hint: '집 구조물을 모두 파괴하세요',
    check: (s) => s.flags.houseDestroyed,
  },
  {
    id: 89, text: '칼 챙기기',
    hint: '검을 인벤토리에서 핫바로 이동하세요',
    check: (s) => s.hotbar.some(slot => slot && ITEMS[slot.id] && ITEMS[slot.id].type === 'weapon'),
  },
  {
    id: 90, text: '집 밖으로 나가기',
    hint: '집 밖으로 이동하세요',
    check: (s) => s.flags.exitedHouse,
  },
  {
    id: 91, text: '엔더 드래곤 둥지로 이동',
    hint: '엔더 드래곤이 있는 중앙으로 이동하세요',
    check: (s) => s.flags.reachedDragonNest,
  },
  {
    id: 92, text: '엔더 수정 설치하기',
    hint: '엔더 수정을 흑요석 기둥 위에 설치하세요',
    check: (s) => s.flags.endCrystalPlaced,
  },
  {
    id: 93, text: '엔더 드래곤 처치하기',
    hint: '엔더 드래곤을 공격해서 처치하세요',
    check: (s) => (s.killed['ender_dragon'] || 0) >= 1,
  },
  {
    id: 94, text: '🎉 최종 게임 클리어!',
    hint: '축하합니다! 모든 미션을 완료했습니다!',
    check: (s) => s.flags.finalClear,
  },

  // Padding missions 95-100
  {
    id: 95, text: '에메랄드 블록 위 점프 3회',
    hint: '에메랄드 블록 위에서 3번 점프하세요',
    check: (s) => (s.flags.emeraldJumps || 0) >= 3,
  },
  {
    id: 96, text: '인벤토리 열고 닫기 3회',
    hint: 'E키로 인벤토리를 3번 열고 닫으세요',
    check: (s) => (s.flags.inventoryOpenCount || 0) >= 3,
  },
  {
    id: 97, text: '블록 10개 이상 설치하기',
    hint: '다양한 블록을 10개 이상 설치하세요',
    check: (s) => (s.stats.blocksPlaced || 0) >= 10,
  },
  {
    id: 98, text: '달리기 (5초 이상)',
    hint: 'Shift를 누르지 않고 5초 이상 이동하세요',
    check: (s) => (s.stats.runTime || 0) >= 5,
  },
  {
    id: 99, text: '점프 10회 이상',
    hint: '스페이스바로 10번 이상 점프하세요',
    check: (s) => (s.stats.jumps || 0) >= 10,
  },
  {
    id: 100, text: '🏆 챔피언 달성!',
    hint: '1분 안에 모든 미션 완료! 당신은 챔피언!',
    check: (s) => s.currentMission >= 100,
  },
];

// Map mission checks to game events
function getMission(index) {
  return MISSIONS[Math.min(index, MISSIONS.length - 1)];
}
