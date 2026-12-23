<template>
  <div ref="stageRef" class="bikini-stage" aria-hidden="true">
    <!-- Dynamic 1:1 pixel-matched ocean backdrop, clouds, kelp & sand -->
    <svg class="bikini-stage__bg" :viewBox="`0 0 ${stageWidth} 55`" preserveAspectRatio="none">
      <defs>
        <linearGradient id="bb-water" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#e0f7ff" stop-opacity="0" />
          <stop offset="12%" stop-color="#e6f8ff" stop-opacity="0.52" />
          <stop offset="100%" stop-color="#cdefff" stop-opacity="0.88" />
        </linearGradient>
        <linearGradient id="bb-pineapple" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#ffd24d" />
          <stop offset="100%" stop-color="#f09b2c" />
        </linearGradient>
        <linearGradient id="bb-krusty-wood" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#b87e4c" />
          <stop offset="100%" stop-color="#8d582e" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" :width="stageWidth" height="55" fill="url(#bb-water)" />

      <!-- Flower-shaped sky clouds placed proportionally across width -->
      <g
        v-for="(cloud, idx) in clouds"
        :key="`cloud-${idx}`"
        :transform="`translate(${cloud.x}, ${cloud.y}) scale(${cloud.scale})`"
        :fill="cloud.color"
        :opacity="cloud.opacity"
      >
        <circle cx="-5" cy="-1.5" r="4.2" />
        <circle cx="0" cy="-4.5" r="4" />
        <circle cx="5" cy="-0.5" r="4" />
        <circle cx="2" cy="4.2" r="4" />
        <circle cx="-4" cy="3.5" r="4" />
        <circle cx="0" cy="0" r="3" :fill="cloud.center" />
      </g>

      <!-- Tiny swaying kelp anchored into the sand -->
      <path
        v-for="(kelp, idx) in kelps"
        :key="`kelp-${idx}`"
        class="bikini-stage__kelp"
        :style="{ animationDuration: `${kelp.duration}s`, animationDelay: `${kelp.delay}s` }"
        :d="kelp.d"
        fill="none"
        :stroke="kelp.color"
        :stroke-width="kelp.width"
        stroke-linecap="round"
      />

      <!-- Small coral silhouette anchored into the sand -->
      <path
        v-if="stageWidth > 320"
        :d="`M${coralX},${sandTopY(coralX) + 1} L${coralX},${sandTopY(coralX) - 7} M${coralX},${sandTopY(coralX) - 4} L${coralX - 4},${sandTopY(coralX) - 7} M${coralX},${sandTopY(coralX) - 5} L${coralX + 4},${sandTopY(coralX) - 8}`"
        stroke="#f598b3"
        stroke-width="2"
        stroke-linecap="round"
        opacity="0.72"
      />

      <!-- Exact sandy floor matching character walking height -->
      <path :d="sandBackPath" fill="#f6df9d" />
      <path :d="sandCrestPath" fill="none" stroke="#e4c56f" stroke-width="1" opacity="0.75" />
      <circle
        v-for="(speck, idx) in sandSpecks"
        :key="`speck-${idx}`"
        :cx="speck.x"
        :cy="speck.y"
        :r="speck.r"
        fill="#d1ae54"
        opacity="0.8"
      />
    </svg>

    <!-- Neighborhood Houses & Krusty Krab (clickable to knock!) -->
    <div
      v-for="building in buildings"
      :key="building.id"
      class="bikini-building"
      :class="[`bikini-building--${building.id}`, { 'is-occupied': buildingOccupants(building.id) > 0 }]"
      :style="buildingStyle(building)"
      @click="knockOnBuilding(building)"
    >
      <span v-if="building.id === 'krusty' && buildingOccupants('krusty') > 0" class="bikini-building__badge">
        🍔×{{ buildingOccupants("krusty") }}
      </span>
      <span v-else-if="buildingOccupants(building.id) > 0" class="bikini-building__badge bikini-building__badge--home">
        🏠
      </span>

      <!-- Starfish's Rock House -->
      <svg v-if="building.id === 'rock'" width="36" height="28" viewBox="0 0 36 28">
        <line x1="18" y1="9" x2="18" y2="2.5" stroke="#c89b3c" stroke-width="1.3" stroke-linecap="round" />
        <line x1="18" y1="4.5" x2="13.5" y2="2.2" stroke="#c89b3c" stroke-width="1.1" stroke-linecap="round" />
        <line x1="18" y1="4.5" x2="22.5" y2="2.2" stroke="#c89b3c" stroke-width="1.1" stroke-linecap="round" />
        <path d="M2,28 C2,14.5 9,8.5 18,8.5 C27,8.5 34,14.5 34,28 Z" fill="#8c6d62" stroke="#5e463d" stroke-width="1.1" />
        <path d="M8,16 Q13,12 19,13" fill="none" stroke="#a6877b" stroke-width="1.2" opacity="0.65" stroke-linecap="round" />
        <path
          class="bikini-building__door"
          d="M14,28 L14,21.5 Q18,19.5 22,21.5 L22,28 Z"
          :fill="building.doorOpen > 0 ? '#4d372f' : '#73564c'"
          stroke="#4d372f"
          stroke-width="0.9"
        />
      </svg>

      <!-- Easter Island Moai House -->
      <svg v-else-if="building.id === 'moai'" width="32" height="38" viewBox="0 0 32 38">
        <rect x="2.5" y="13" width="3.5" height="9" rx="1.2" fill="#4f6b85" stroke="#304659" stroke-width="0.9" />
        <rect x="26" y="13" width="3.5" height="9" rx="1.2" fill="#4f6b85" stroke="#304659" stroke-width="0.9" />
        <path d="M6,38 L7.5,7.5 Q16,4.5 24.5,7.5 L26,38 Z" fill="#5c7d99" stroke="#304659" stroke-width="1.1" />
        <path d="M7.8,13 Q16,10.8 24.2,13 L23.5,15.5 Q16,13.8 8.5,15.5 Z" fill="#48647d" />
        <circle cx="11.8" cy="17.2" r="2.7" :fill="buildingOccupants('moai') > 0 ? '#ffe58f' : '#a7cce0'" stroke="#304659" stroke-width="0.9" />
        <circle cx="20.2" cy="17.2" r="2.7" :fill="buildingOccupants('moai') > 0 ? '#ffe58f' : '#a7cce0'" stroke="#304659" stroke-width="0.9" />
        <path d="M14.2,14.5 L17.8,14.5 L18.8,25.5 Q16,27 13.2,25.5 Z" fill="#6b8fad" stroke="#304659" stroke-width="0.9" stroke-linejoin="round" />
        <path
          class="bikini-building__door"
          d="M12.2,38 L12.2,29 Q16,27 19.8,29 L19.8,38 Z"
          :fill="building.doorOpen > 0 ? '#382515' : '#8a5d36'"
          stroke="#472f1b"
          stroke-width="0.9"
        />
        <circle cx="18" cy="33.5" r="0.8" fill="#e6c36c" />
      </svg>

      <!-- Sponge's Pineapple House -->
      <svg v-else-if="building.id === 'pineapple'" width="36" height="43" viewBox="0 0 36 43">
        <path d="M18,15 L10,5.5 L15.5,12 L14,2 L18,10.5 L22,2 L20.5,12 L26,5.5 Z" fill="#46a85c" stroke="#2c733b" stroke-width="0.8" stroke-linejoin="round" />
        <path d="M26,20 L31.5,20 L31.5,14.5 L29,14.5 L29,17.5" fill="none" stroke="#6d8ea3" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M6.5,43 C4.5,31 7,15.5 18,14.5 C29,15.5 31.5,31 29.5,43 Z" fill="url(#bb-pineapple)" stroke="#b86b14" stroke-width="1.1" />
        <path d="M10,21 L26,37 M15,17 L28,30 M8,29 L21,42 M26,21 L10,37 M21,17 L8,30 M28,29 L15,42" stroke="#c9791a" stroke-width="0.7" opacity="0.55" />
        <circle cx="11.5" cy="24.5" r="2.7" :fill="buildingOccupants('pineapple') > 0 ? '#fff099' : '#b8e8ff'" stroke="#5e7f94" stroke-width="1" />
        <circle cx="24" cy="29" r="2.7" :fill="buildingOccupants('pineapple') > 0 ? '#fff099' : '#b8e8ff'" stroke="#5e7f94" stroke-width="1" />
        <path
          class="bikini-building__door"
          d="M13,43 L13,34 Q18,30.5 23,34 L23,43 Z"
          :fill="building.doorOpen > 0 ? '#2b4759' : '#7ba0b8'"
          stroke="#466275"
          stroke-width="1"
        />
        <circle cx="20.4" cy="38.2" r="1" fill="#d9eefc" />
      </svg>

      <!-- Krusty Krab (far right!) -->
      <svg v-else width="56" height="40" viewBox="0 0 56 40">
        <line x1="7" y1="11" x2="7" y2="5.5" stroke="#5e3e22" stroke-width="1.1" />
        <line x1="49" y1="11" x2="49" y2="5.5" stroke="#5e3e22" stroke-width="1.1" />
        <path d="M7,6 Q28,11.5 49,6" fill="none" stroke="#666" stroke-width="0.7" />
        <polygon points="12,7.2 15,8 13,10.5" fill="#e64e4e" />
        <polygon points="20,8.6 23,9 21.2,11.5" fill="#f7ca44" />
        <polygon points="29,9 32,8.8 30.8,11.4" fill="#46a6e6" />
        <polygon points="38,8.1 41,7.4 39.8,10.2" fill="#59c26b" />
        <polygon points="44,6.9 47,6.2 46,9" fill="#f27ba8" />
        <path d="M3,40 L3,19 C3,11 13,9.5 28,9.5 C43,9.5 53,11 53,19 L53,40 Z" fill="url(#bb-krusty-wood)" stroke="#59361c" stroke-width="1.1" />
        <line x1="12" y1="11" x2="12" y2="40" stroke="#5e3a1f" stroke-width="0.8" opacity="0.65" />
        <line x1="20" y1="10" x2="20" y2="40" stroke="#5e3a1f" stroke-width="0.8" opacity="0.65" />
        <line x1="36" y1="10" x2="36" y2="40" stroke="#5e3a1f" stroke-width="0.8" opacity="0.65" />
        <line x1="44" y1="11" x2="44" y2="40" stroke="#5e3a1f" stroke-width="0.8" opacity="0.65" />
        <rect x="6" y="21" width="12.5" height="11" rx="1.5" :fill="buildingOccupants('krusty') > 0 ? '#ffe794' : '#b8e8fa'" stroke="#59361c" stroke-width="0.9" />
        <rect x="37.5" y="21" width="12.5" height="11" rx="1.5" :fill="buildingOccupants('krusty') > 0 ? '#ffe794' : '#b8e8fa'" stroke="#59361c" stroke-width="0.9" />
        <rect x="19" y="13.5" width="18" height="6.2" rx="1.5" fill="#fff4d4" stroke="#b54434" stroke-width="0.9" />
        <text x="28" y="18.3" text-anchor="middle" font-size="4.6" font-weight="800" fill="#b54434">蟹堡王</text>
        <rect
          class="bikini-building__door"
          x="21"
          y="22.5"
          width="14"
          height="17.5"
          rx="1"
          :fill="building.doorOpen > 0 ? '#362314' : '#8ed1eb'"
          stroke="#4d2f18"
          stroke-width="1"
        />
        <line x1="28" y1="22.5" x2="28" y2="40" stroke="#4d2f18" stroke-width="0.9" />
        <circle cx="26.2" cy="32" r="0.7" fill="#f7ca44" />
        <circle cx="29.8" cy="32" r="0.7" fill="#f7ca44" />
      </svg>
    </div>

    <!-- Rising bubbles -->
    <span
      v-for="(bubble, idx) in bubbles"
      :key="`bubble-${idx}`"
      class="bikini-stage__bubble"
      :style="bubble"
    ></span>

    <!-- Autonomous residents grounded directly on the sand -->
    <div
      v-for="resident in residents"
      :key="resident.id"
      class="bikini-resident"
      :class="[
        `bikini-resident--${resident.state}`,
        `bikini-resident--${resident.id}`,
        { 'is-entering': resident.state === 'entering', 'is-exiting': resident.state === 'exiting' }
      ]"
      :style="residentStyle(resident)"
      @click="pokeResident(resident)"
    >
      <span v-if="resident.emote && resident.state !== 'inside'" class="bikini-resident__emote">{{ resident.emote }}</span>
      <span v-if="resident.state !== 'inside'" class="bikini-resident__shadow"></span>

      <span class="bikini-resident__sprite">
        <!-- Sponge -->
        <svg v-if="resident.id === 'sponge'" class="bikini-resident__svg" :style="svgFlipStyle(resident)" width="25" height="30" viewBox="0 0 28 32">
          <g class="bikini-limb bikini-limb--left">
            <line x1="10" y1="24" x2="10" y2="29.5" stroke="#f5d942" stroke-width="2" stroke-linecap="round" />
            <ellipse cx="11.2" cy="30.5" rx="2.6" ry="1.5" fill="#2c2c2c" />
          </g>
          <g class="bikini-limb bikini-limb--right">
            <line x1="18" y1="24" x2="18" y2="29.5" stroke="#f5d942" stroke-width="2" stroke-linecap="round" />
            <ellipse cx="19.2" cy="30.5" rx="2.6" ry="1.5" fill="#2c2c2c" />
          </g>
          <path class="bikini-arm bikini-arm--left" d="M5,16 Q2,18 3,21" fill="none" stroke="#f5d942" stroke-width="2" stroke-linecap="round" />
          <rect x="4" y="2.5" width="20" height="17" rx="3" fill="#ffdf40" stroke="#c89f18" stroke-width="1.2" />
          <circle cx="7.5" cy="6" r="1.4" fill="#d9b31c" opacity="0.65" />
          <circle cx="20.5" cy="7" r="1.2" fill="#d9b31c" opacity="0.65" />
          <circle cx="6.8" cy="16" r="1.1" fill="#d9b31c" opacity="0.65" />
          <circle cx="21" cy="15" r="1.3" fill="#d9b31c" opacity="0.65" />
          <circle cx="11.2" cy="10" r="3" fill="#fff" stroke="#7c6a22" stroke-width="0.6" />
          <circle cx="17" cy="10" r="3" fill="#fff" stroke="#7c6a22" stroke-width="0.6" />
          <circle cx="12.2" cy="10.2" r="1.4" fill="#46a6ff" />
          <circle cx="18" cy="10.2" r="1.4" fill="#46a6ff" />
          <circle cx="12.4" cy="10.2" r="0.8" fill="#1a1a1a" />
          <circle cx="18.2" cy="10.2" r="0.8" fill="#1a1a1a" />
          <circle cx="8" cy="13" r="1.2" fill="#ff8f8f" opacity="0.65" />
          <circle cx="20.3" cy="13" r="1.2" fill="#ff8f8f" opacity="0.65" />
          <path d="M10.5,14 Q14,16.7 17.8,14" fill="none" stroke="#8a4b1f" stroke-width="1" stroke-linecap="round" />
          <rect x="12.3" y="15.2" width="1.7" height="1.8" rx="0.3" fill="#fff" stroke="#8a4b1f" stroke-width="0.4" />
          <rect x="14.5" y="15.2" width="1.7" height="1.8" rx="0.3" fill="#fff" stroke="#8a4b1f" stroke-width="0.4" />
          <rect x="4.5" y="19" width="19" height="3" fill="#ffffff" stroke="#c8c8c8" stroke-width="0.6" />
          <rect x="4.5" y="21.7" width="19" height="3.6" rx="0.8" fill="#8b5a2b" stroke="#613d1c" stroke-width="0.8" />
          <rect x="6" y="22.7" width="3" height="1.2" rx="0.3" fill="#2c2c2c" />
          <rect x="11" y="22.7" width="3" height="1.2" rx="0.3" fill="#2c2c2c" />
          <rect x="16" y="22.7" width="3" height="1.2" rx="0.3" fill="#2c2c2c" />
          <polygon points="14,19 15.6,20.7 14,23.3 12.4,20.7" fill="#e64545" />
          <path class="bikini-arm bikini-arm--right" d="M23,16 Q26,14 25.5,10.5" fill="none" stroke="#f5d942" stroke-width="2" stroke-linecap="round" />
        </svg>

        <!-- Starfish -->
        <svg v-else-if="resident.id === 'star'" class="bikini-resident__svg" :style="svgFlipStyle(resident)" width="24" height="28" viewBox="0 0 28 31">
          <g class="bikini-limb bikini-limb--left">
            <ellipse cx="10.2" cy="27.8" rx="2.9" ry="3.2" fill="#ff9bb2" stroke="#d36a84" stroke-width="1" />
          </g>
          <g class="bikini-limb bikini-limb--right">
            <ellipse cx="17.8" cy="27.8" rx="2.9" ry="3.2" fill="#ff9bb2" stroke="#d36a84" stroke-width="1" />
          </g>
          <path
            d="M14,2 C16.4,2 18.2,6.8 19.6,11.8 C22.5,12.6 26,14.1 25.5,16.4 C25,18.3 22,18.2 19.8,17.8 C20.4,21.1 20.6,24.1 20.2,26.1 L7.8,26.1 C7.4,24.1 7.6,21.1 8.2,17.8 C6,18.2 3,18.3 2.5,16.4 C2,14.1 5.5,12.6 8.4,11.8 C9.8,6.8 11.6,2 14,2 Z"
            fill="#ffa6ba"
            stroke="#d36a84"
            stroke-width="1.2"
            stroke-linejoin="round"
          />
          <path d="M7.5,21.4 L20.5,21.4 L20.2,26.1 L14.8,26.1 L14,24.4 L13.2,26.1 L7.8,26.1 Z" fill="#8ad857" stroke="#5b9f32" stroke-width="0.9" />
          <circle cx="10.5" cy="23.6" r="1.1" fill="#b46ef0" opacity="0.85" />
          <circle cx="17.6" cy="23.1" r="1" fill="#b46ef0" opacity="0.85" />
          <path d="M9.8,9.4 Q11.5,8.3 13,9.4" fill="none" stroke="#8a3b4e" stroke-width="1.1" stroke-linecap="round" />
          <path d="M15,9.4 Q16.5,8.3 18.2,9.4" fill="none" stroke="#8a3b4e" stroke-width="1.1" stroke-linecap="round" />
          <ellipse cx="12" cy="12.6" rx="2.2" ry="2.7" fill="#fff" stroke="#8a3b4e" stroke-width="0.6" />
          <ellipse cx="16.2" cy="12.6" rx="2.2" ry="2.7" fill="#fff" stroke="#8a3b4e" stroke-width="0.6" />
          <circle cx="12.7" cy="12.8" r="0.9" fill="#1a1a1a" />
          <circle cx="16.9" cy="12.8" r="0.9" fill="#1a1a1a" />
          <path d="M10.5,16.8 Q14.2,19.8 17.5,16.8" fill="none" stroke="#8a3b4e" stroke-width="1" stroke-linecap="round" />
        </svg>

        <!-- Snail -->
        <svg v-else-if="resident.id === 'snail'" class="bikini-resident__svg" :style="svgFlipStyle(resident)" width="24" height="18" viewBox="0 0 26 20">
          <path
            d="M2.2,18.2 Q2.2,15.2 6.8,15.2 L18.4,15.2 Q21.6,15.2 22.3,12.2 L23.8,12.2 Q24.2,19.6 19.2,19.6 L5.2,19.6 Q2.2,19.6 2.2,18.2 Z"
            fill="#67d5e8"
            stroke="#2f90a3"
            stroke-width="1"
            stroke-linejoin="round"
          />
          <path d="M4.8,19.2 Q12,20 19.2,19.2" fill="none" stroke="#f29cc1" stroke-width="1.3" stroke-linecap="round" />
          <circle cx="11" cy="11.2" r="6.8" fill="#ff9cc2" stroke="#c8648c" stroke-width="1.1" />
          <path d="M11,11.2 m-4.5,0 a4.5,4.5 0 1,1 7.2,3.5" fill="none" stroke="#d95889" stroke-width="1.4" stroke-linecap="round" />
          <circle cx="10.2" cy="7.9" r="1.1" fill="#5da9ff" />
          <circle cx="13.8" cy="12.9" r="1" fill="#5da9ff" />
          <circle cx="7.4" cy="12.7" r="0.9" fill="#5da9ff" />
          <line x1="20" y1="12.5" x2="19.5" y2="5.8" stroke="#42b7cc" stroke-width="1.4" stroke-linecap="round" />
          <line x1="22.2" y1="12.7" x2="23.4" y2="6.4" stroke="#42b7cc" stroke-width="1.4" stroke-linecap="round" />
          <circle cx="19.5" cy="4.8" r="2.2" fill="#fff" stroke="#2f90a3" stroke-width="0.7" />
          <circle cx="23.5" cy="5.4" r="2.2" fill="#fff" stroke="#2f90a3" stroke-width="0.7" />
          <circle cx="20.2" cy="4.8" r="0.95" fill="#e65353" />
          <circle cx="24.2" cy="5.4" r="0.95" fill="#e65353" />
        </svg>

        <!-- Image #1 左一：黃綠神經質小魚（大圓眼、坐木箱抱膝咬手） -->
        <svg v-else-if="resident.id === 'fishCrate'" class="bikini-resident__svg" :style="svgFlipStyle(resident)" width="24" height="27" viewBox="0 0 26 30">
          <!-- Wooden crate base flush at y=30 -->
          <rect x="2" y="21.5" width="22" height="8.5" rx="0.8" fill="#8f5b34" stroke="#4e2e17" stroke-width="1" />
          <line x1="2.5" y1="25.7" x2="23.5" y2="25.7" stroke="#5e371c" stroke-width="0.8" />
          <line x1="8" y1="21.8" x2="8" y2="29.8" stroke="#5e371c" stroke-width="0.7" opacity="0.75" />
          <line x1="18" y1="21.8" x2="18" y2="29.8" stroke="#5e371c" stroke-width="0.7" opacity="0.75" />
          <!-- Hunched teal shorts bottom -->
          <ellipse cx="12" cy="18.5" rx="7.2" ry="3.4" fill="#3a9db3" stroke="#256775" stroke-width="0.9" />
          <!-- Pale chartreuse round body -->
          <path
            d="M5.5,19 C4.5,13 7,7.2 12.8,7.2 C18.5,7.2 21,12.2 20,18.5 L5.5,19 Z"
            fill="#d9e388"
            stroke="#8a9144"
            stroke-width="1"
          />
          <!-- Tiny white shirt peek -->
          <path d="M5.6,15.2 L10.5,16.2 L9.5,20 L5.8,19 Z" fill="#f7f9fa" stroke="#b9c2c7" stroke-width="0.6" />
          <!-- Big bulging white eyes on top -->
          <circle cx="11.2" cy="5.8" r="3.4" fill="#fff" stroke="#7d8540" stroke-width="0.8" />
          <circle cx="17.2" cy="5.8" r="3.4" fill="#fff" stroke="#7d8540" stroke-width="0.8" />
          <circle cx="12.2" cy="5.8" r="1.1" fill="#1a1a1a" />
          <circle cx="18.2" cy="5.8" r="1.1" fill="#1a1a1a" />
          <!-- Nervous mouth + striped arm holding finger up to mouth -->
          <path d="M16.5,11.6 Q19.5,11.8 20.5,14.8 L16.2,14.2 Z" fill="#9cc46b" stroke="#688543" stroke-width="0.8" stroke-linejoin="round" />
          <path d="M10.5,18.8 L19.8,17.8" stroke="#c8d474" stroke-width="2.4" stroke-linecap="round" />
          <path d="M10.5,18.8 L19.8,17.8" stroke="#7d8540" stroke-width="0.6" stroke-dasharray="1.5 1.5" stroke-linecap="round" />
        </svg>

        <!-- Image #1 左二：咖啡棕魚（紫 Polo 衫＋藍短褲＋拿飲料杯） -->
        <svg v-else-if="resident.id === 'fishBrown'" class="bikini-resident__svg" :style="svgFlipStyle(resident)" width="25" height="33" viewBox="0 0 26 36">
          <!-- Striped tan fin legs flush at y=36 -->
          <g class="bikini-limb bikini-limb--left">
            <rect x="8.8" y="29" width="3.2" height="6.8" rx="1" fill="#d9c29e" stroke="#6e543b" stroke-width="0.8" />
            <line x1="10.4" y1="29.3" x2="10.4" y2="35.5" stroke="#8f6f4f" stroke-width="0.7" />
          </g>
          <g class="bikini-limb bikini-limb--right">
            <rect x="13.8" y="29" width="3.2" height="6.8" rx="1" fill="#d9c29e" stroke="#6e543b" stroke-width="0.8" />
            <line x1="15.4" y1="29.3" x2="15.4" y2="35.5" stroke="#8f6f4f" stroke-width="0.7" />
          </g>
          <!-- Tall brown fish head -->
          <path d="M6.8,16 C6.5,7.2 9.2,4.5 13,4.5 C16.8,4.5 19.5,7.2 19.2,16 Z" fill="#a87d5b" stroke="#63452e" stroke-width="1" />
          <!-- Thick peach frown lips -->
          <ellipse cx="14.2" cy="13.8" rx="4.2" ry="1.8" fill="#ebc7ab" stroke="#7d5940" stroke-width="0.8" />
          <line x1="10.5" y1="14" x2="17.8" y2="13.7" stroke="#7d5940" stroke-width="0.7" />
          <!-- Droopy tan eyelids -->
          <ellipse cx="11" cy="7.2" rx="2.6" ry="2.6" fill="#fff" stroke="#63452e" stroke-width="0.6" />
          <ellipse cx="15.8" cy="7.2" rx="2.6" ry="2.6" fill="#fff" stroke="#63452e" stroke-width="0.6" />
          <path d="M8.4,6.4 L13.6,6.4 L13.6,4.5 L8.4,4.5 Z" fill="#c9a17a" />
          <path d="M13.2,6.4 L18.4,6.4 L18.4,4.5 L13.2,4.5 Z" fill="#c9a17a" />
          <circle cx="11.6" cy="7.6" r="0.9" fill="#1a1a1a" />
          <circle cx="16.4" cy="7.6" r="0.9" fill="#1a1a1a" />
          <!-- Purple polo shirt & collar -->
          <path d="M5.5,16 L20.5,16 L21.2,26.8 L4.8,26.8 Z" fill="#8e74b8" stroke="#533f75" stroke-width="0.9" stroke-linejoin="round" />
          <path d="M9.5,16 L13,19 L16.5,16" fill="#a78fd0" stroke="#533f75" stroke-width="0.7" />
          <!-- Blue shorts -->
          <rect x="6" y="26.5" width="14" height="3.2" rx="0.6" fill="#4f83bd" stroke="#2d5480" stroke-width="0.8" />
          <!-- Striped arms + holding lavender cup -->
          <path d="M6.2,19 L3.8,25.5" stroke="#d9c29e" stroke-width="2.6" stroke-linecap="round" />
          <path d="M19.8,19 L17.8,23.5" stroke="#d9c29e" stroke-width="2.6" stroke-linecap="round" />
          <rect x="11.2" y="20.2" width="5.2" height="5.6" rx="1" fill="#d8c8eb" stroke="#7c639c" stroke-width="0.7" />
          <ellipse cx="13.8" cy="20.2" rx="2.6" ry="0.9" fill="#efe6fa" stroke="#7c639c" stroke-width="0.6" />
        </svg>

        <!-- Image #1 中間：淺藍酷酷魚（白 T 恤＋紅短褲・雙手插口袋） -->
        <svg v-else-if="resident.id === 'fishCool'" class="bikini-resident__svg" :style="svgFlipStyle(resident)" width="25" height="33" viewBox="0 0 26 36">
          <!-- Striped teal legs flush at y=36 -->
          <g class="bikini-limb bikini-limb--left">
            <rect x="8.8" y="29" width="3.2" height="6.8" rx="1" fill="#9cd3e0" stroke="#457887" stroke-width="0.8" />
            <line x1="10.4" y1="29.3" x2="10.4" y2="35.5" stroke="#508d9e" stroke-width="0.7" />
          </g>
          <g class="bikini-limb bikini-limb--right">
            <rect x="13.8" y="29" width="3.2" height="6.8" rx="1" fill="#9cd3e0" stroke="#457887" stroke-width="0.8" />
            <line x1="15.4" y1="29.3" x2="15.4" y2="35.5" stroke="#508d9e" stroke-width="0.7" />
          </g>
          <!-- Light blue oval fish head -->
          <path d="M6.8,14.5 C6.8,6.8 9.2,4.2 13,4.2 C16.8,4.2 19.2,6.8 19.2,14.5 Z" fill="#93cce8" stroke="#437691" stroke-width="1" />
          <!-- Coral pink thick deadpan lips -->
          <ellipse cx="13.8" cy="12.2" rx="4.4" ry="1.8" fill="#f598a2" stroke="#9e4f58" stroke-width="0.8" />
          <line x1="10" y1="12.2" x2="17.6" y2="12.2" stroke="#9e4f58" stroke-width="0.7" />
          <!-- Flat half-closed deadpan eyelids -->
          <ellipse cx="10.6" cy="7.4" rx="2.7" ry="2.2" fill="#fff" stroke="#437691" stroke-width="0.6" />
          <ellipse cx="15.6" cy="7.4" rx="2.7" ry="2.2" fill="#fff" stroke="#437691" stroke-width="0.6" />
          <path d="M7.9,7.1 L13.3,7.1 L13.3,4.8 L7.9,4.8 Z" fill="#8bc5e3" />
          <path d="M12.9,7.1 L18.3,7.1 L18.3,4.8 L12.9,4.8 Z" fill="#8bc5e3" />
          <circle cx="11.2" cy="8.1" r="0.85" fill="#1a1a1a" />
          <circle cx="16.2" cy="8.1" r="0.85" fill="#1a1a1a" />
          <!-- White t-shirt -->
          <path d="M6.2,14.5 L19.8,14.5 L20.2,23.2 L5.8,23.2 Z" fill="#f7f9fb" stroke="#b3c0c9" stroke-width="0.9" stroke-linejoin="round" />
          <!-- Bright red shorts -->
          <path d="M6.2,23 L19.8,23 L19.2,29.5 L14,29.5 L13,26.8 L12,29.5 L6.8,29.5 Z" fill="#d92d2d" stroke="#8a1a1a" stroke-width="0.9" stroke-linejoin="round" />
          <!-- Striped teal arms tucked right into pockets! -->
          <path d="M6.4,17.5 Q3.2,21.5 8.5,25.2" fill="none" stroke="#9cd3e0" stroke-width="2.7" stroke-linecap="round" />
          <path d="M6.4,17.5 Q3.2,21.5 8.5,25.2" fill="none" stroke="#4f8b9c" stroke-width="0.7" stroke-dasharray="1.5 1.5" stroke-linecap="round" />
          <path d="M19.6,17.5 Q22.8,21.5 17.5,25.2" fill="none" stroke="#9cd3e0" stroke-width="2.7" stroke-linecap="round" />
          <path d="M19.6,17.5 Q22.8,21.5 17.5,25.2" fill="none" stroke="#4f8b9c" stroke-width="0.7" stroke-dasharray="1.5 1.5" stroke-linecap="round" />
        </svg>

        <!-- Image #1 中右：米黃上班族魚（黑皮帶白扣＋藍長褲＋夾白文件） -->
        <svg v-else-if="resident.id === 'fishOffice'" class="bikini-resident__svg" :style="svgFlipStyle(resident)" width="26" height="34" viewBox="0 0 28 36">
          <!-- Blue pants legs flush at y=36 -->
          <g class="bikini-limb bikini-limb--left">
            <path d="M9.8,26.8 L7.5,35.6 L12.2,35.6 L13.4,26.8 Z" fill="#3f7bb8" stroke="#244b73" stroke-width="0.8" stroke-linejoin="round" />
          </g>
          <g class="bikini-limb bikini-limb--right">
            <path d="M14.2,26.8 L15.4,35.6 L20.2,35.6 L17.8,26.8 Z" fill="#3f7bb8" stroke="#244b73" stroke-width="0.8" stroke-linejoin="round" />
          </g>
          <!-- Tall cream-beige fish body -->
          <path d="M7.5,23 C7.2,8.5 9.8,4 14,4 C18.2,4 20.5,8.5 20.2,23 Z" fill="#dbd19c" stroke="#857c51" stroke-width="1" />
          <!-- Black belt with white buckle -->
          <rect x="7.8" y="22.8" width="12.2" height="2.7" fill="#1e2228" />
          <rect x="12.2" y="22.4" width="4" height="3.5" rx="0.5" fill="#eff2f6" stroke="#1e2228" stroke-width="0.5" />
          <!-- Blue pelvis top -->
          <rect x="8.2" y="25.3" width="11.4" height="2.6" fill="#3f7bb8" />
          <!-- Sleepy half-closed eyes -->
          <ellipse cx="11.8" cy="7.6" rx="2.7" ry="2.4" fill="#fff" stroke="#857c51" stroke-width="0.6" />
          <ellipse cx="16.8" cy="7.6" rx="2.7" ry="2.4" fill="#fff" stroke="#857c51" stroke-width="0.6" />
          <path d="M9.1,7.2 L14.5,7.2 L14.5,4.9 L9.1,4.9 Z" fill="#cfc38a" />
          <path d="M14.1,7.2 L19.5,7.2 L19.5,4.9 L14.1,4.9 Z" fill="#cfc38a" />
          <circle cx="12.3" cy="8.2" r="0.85" fill="#1a1a1a" />
          <circle cx="17.3" cy="8.2" r="0.85" fill="#1a1a1a" />
          <!-- Downturned grumpy tan mouth -->
          <path d="M9.5,13.8 Q14.2,9.8 19,13.8 Q14.2,12.8 9.5,13.8 Z" fill="#c7a56e" stroke="#78633e" stroke-width="0.8" stroke-linejoin="round" />
          <!-- Striped arms + white folded document under back arm -->
          <path d="M19.8,17.5 L24.5,23" stroke="#dbd19c" stroke-width="2.5" stroke-linecap="round" />
          <path d="M8.2,17.5 L3.8,22.5" stroke="#dbd19c" stroke-width="2.5" stroke-linecap="round" />
          <path d="M4.2,20.2 L9.5,21.2 L8.8,26.8 L3.2,25.6 Z" fill="#f5f7fa" stroke="#a6b0ba" stroke-width="0.8" stroke-linejoin="round" />
        </svg>

        <!-- Image #1 最右邊：橘紅魚（淺藍毛衣） -->
        <svg v-else-if="resident.id === 'fishOrange'" class="bikini-resident__svg" :style="svgFlipStyle(resident)" width="25" height="33" viewBox="0 0 26 36">
          <!-- Striped orange-yellow legs flush at y=36 -->
          <g class="bikini-limb bikini-limb--left">
            <rect x="8.8" y="28.5" width="3.2" height="7.2" rx="1" fill="#f5ca7d" stroke="#a86d28" stroke-width="0.8" />
            <line x1="10.4" y1="28.8" x2="10.4" y2="35.4" stroke="#d48935" stroke-width="0.7" />
          </g>
          <g class="bikini-limb bikini-limb--right">
            <rect x="13.8" y="28.5" width="3.2" height="7.2" rx="1" fill="#f5ca7d" stroke="#a86d28" stroke-width="0.8" />
            <line x1="15.4" y1="28.8" x2="15.4" y2="35.4" stroke="#d48935" stroke-width="0.7" />
          </g>
          <!-- Tall vivid orange-red fish body -->
          <path d="M6.8,17.5 C6.5,7.2 9.2,4.5 13,4.5 C16.8,4.5 19.5,7.2 19.2,17.5 L18.2,28.5 L7.8,28.5 Z" fill="#eb5d38" stroke="#96341c" stroke-width="1" />
          <!-- Droopy eyes -->
          <ellipse cx="10.9" cy="7.4" rx="2.5" ry="2.4" fill="#fff" stroke="#96341c" stroke-width="0.6" />
          <ellipse cx="15.7" cy="7.4" rx="2.5" ry="2.4" fill="#fff" stroke="#96341c" stroke-width="0.6" />
          <path d="M8.4,6.9 L13.4,6.9 L13.4,4.8 L8.4,4.8 Z" fill="#e05632" />
          <path d="M13.2,6.9 L18.2,6.9 L18.2,4.8 L13.2,4.8 Z" fill="#e05632" />
          <circle cx="11.5" cy="8" r="0.85" fill="#1a1a1a" />
          <circle cx="16.3" cy="8" r="0.85" fill="#1a1a1a" />
          <!-- Golden-orange downturned lips -->
          <path d="M9.2,13.6 Q13.8,9.8 18.2,13.6 Q13.8,12.8 9.2,13.6 Z" fill="#f0b65b" stroke="#9e6d24" stroke-width="0.8" />
          <!-- Sky-blue pullover sweater -->
          <path d="M6,16.8 L20,16.8 L20.4,26.2 L5.6,26.2 Z" fill="#92c2dc" stroke="#4d7c96" stroke-width="0.9" stroke-linejoin="round" />
          <!-- Striped arms -->
          <path class="bikini-arm bikini-arm--right" d="M19.8,19.2 L23.4,24" stroke="#f5ca7d" stroke-width="2.5" stroke-linecap="round" />
          <path d="M6.2,19.2 L2.8,24" stroke="#f5ca7d" stroke-width="2.5" stroke-linecap="round" />
        </svg>

        <!-- Image #1 前排趴沙魚（淺藍身體＋綠花紋泳褲＋紫色蝴蝶結，趴在沙子上） -->
        <svg v-else-if="resident.id === 'fishLounge'" class="bikini-resident__svg" :style="svgFlipStyle(resident)" width="38" height="14" viewBox="0 0 42 15.2">
          <!-- Striped fin legs stretched out flat flush at y=15.5 -->
          <rect x="27" y="10" width="13.5" height="2.4" rx="1" fill="#5fb6e8" stroke="#2c6f96" stroke-width="0.7" />
          <rect x="27" y="12.6" width="13.5" height="2.4" rx="1" fill="#5fb6e8" stroke="#2c6f96" stroke-width="0.7" />
          <!-- Lime green swim trunks with dark green spots -->
          <rect x="17" y="7.8" width="11.5" height="7.4" rx="1.6" fill="#a2c94d" stroke="#536b22" stroke-width="0.9" />
          <circle cx="20.2" cy="10.8" r="1.4" fill="#3f571d" />
          <circle cx="24.8" cy="12.4" r="1.5" fill="#3f571d" />
          <circle cx="23.5" cy="9.2" r="1" fill="#3f571d" />
          <!-- Blue lying upper body -->
          <path d="M2.5,14.2 Q2.5,8.2 10.5,8.2 L17.5,8.2 L17.5,15 L4,15 Q2.5,15 2.5,14.2 Z" fill="#5fb6e8" stroke="#2c6f96" stroke-width="0.9" />
          <!-- Raised dorsal fin -->
          <path d="M10.5,8.2 Q14.5,3.2 18.8,7.2" fill="#53a7d9" stroke="#2c6f96" stroke-width="0.8" />
          <!-- Purple collar / bow tie -->
          <path d="M10.2,8.4 L13.8,6.2 L13.2,10.2 Z" fill="#9a74c4" stroke="#5a3f78" stroke-width="0.7" />
          <!-- Sleepy eyes resting near sand -->
          <circle cx="6.2" cy="11.8" r="2.2" fill="#fff" stroke="#2c6f96" stroke-width="0.6" />
          <circle cx="8.8" cy="12" r="2" fill="#fff" stroke="#2c6f96" stroke-width="0.6" />
          <path d="M4.2,11.6 L8.4,11.6" stroke="#2c6f96" stroke-width="1" stroke-linecap="round" />
        </svg>

        <!-- Image #2 苦瓜魚（Kevin the Sea Cucumber!! 綠長筒身＋頭頂蒂頭＋深綠凸點＋淡紫臉＋紫條紋手腳） -->
        <svg v-else class="bikini-resident__svg" :style="svgFlipStyle(resident)" width="22" height="34" viewBox="0 0 24 37">
          <!-- Cute bent lavender fin feet flush at y=37 -->
          <g class="bikini-limb bikini-limb--left">
            <path d="M8.8,29.5 L8.8,34.5 Q8.8,36.4 6.2,36.4 L10.8,36.4 Q11.4,36.4 11.4,34.5 L11.4,29.5 Z" fill="#d3cbed" stroke="#6f6399" stroke-width="0.8" stroke-linejoin="round" />
          </g>
          <g class="bikini-limb bikini-limb--right">
            <path d="M13.2,29.5 L13.2,34.5 Q13.2,36.4 15.8,36.4 L17.8,36.4 Q15.4,36.4 15.4,34.5 L15.4,29.5 Z" fill="#d3cbed" stroke="#6f6399" stroke-width="0.8" stroke-linejoin="round" />
          </g>
          <!-- Little green top stem nub -->
          <rect x="10.4" y="0.8" width="3.2" height="4.8" rx="1.4" fill="#7ab830" stroke="#456e17" stroke-width="0.8" />
          <!-- Tall rounded lime-olive sea cucumber body -->
          <path
            d="M4.8,14 C4.8,7.2 7.8,4.6 12,4.6 C16.2,4.6 19.2,7.2 19.2,14 L19.4,23.5 C19.4,28.5 16.4,30.2 12,30.2 C7.6,30.2 4.6,28.5 4.6,23.5 Z"
            fill="#78b830"
            stroke="#456e17"
            stroke-width="1"
          />
          <!-- Characteristic bitter-melon / sea-cucumber bumps -->
          <circle cx="7.4" cy="18.2" r="1.2" fill="#5e9622" stroke="#426b15" stroke-width="0.5" />
          <circle cx="10.5" cy="21.4" r="1.1" fill="#5e9622" stroke="#426b15" stroke-width="0.5" />
          <circle cx="15.8" cy="20.4" r="1.2" fill="#5e9622" stroke="#426b15" stroke-width="0.5" />
          <circle cx="8.2" cy="25.2" r="1.1" fill="#5e9622" stroke="#426b15" stroke-width="0.5" />
          <circle cx="15.4" cy="26.4" r="1.1" fill="#5e9622" stroke="#426b15" stroke-width="0.5" />
          <!-- Lavender-gray recessed face patch -->
          <rect x="7.8" y="8.2" width="10.2" height="9.2" rx="4.2" fill="#cbc5e3" stroke="#6f6399" stroke-width="0.7" />
          <!-- Two big close-set white eyes with annoyed black dots -->
          <circle cx="11.8" cy="11.2" r="2.2" fill="#fff" stroke="#6f6399" stroke-width="0.5" />
          <circle cx="15.4" cy="11.2" r="2.1" fill="#fff" stroke="#6f6399" stroke-width="0.5" />
          <circle cx="12.6" cy="11.2" r="0.8" fill="#1a1a1a" />
          <circle cx="16.1" cy="11.2" r="0.8" fill="#1a1a1a" />
          <!-- Flat skeptical mouth line -->
          <path d="M10.8,14.8 L16.4,14.8 M10.6,13.9 Q10.2,14.8 10.6,15.7" fill="none" stroke="#5f5485" stroke-width="0.8" stroke-linecap="round" />
          <!-- Striped pale lavender arms hanging by sides -->
          <path d="M5,19 Q2.2,23.2 4.2,27.8" fill="none" stroke="#d5cef0" stroke-width="2.6" stroke-linecap="round" />
          <path d="M5,19 Q2.2,23.2 4.2,27.8" fill="none" stroke="#7d70ab" stroke-width="0.7" stroke-dasharray="1.5 1.5" stroke-linecap="round" />
          <path class="bikini-arm bikini-arm--right" d="M19,19 Q21.8,23.2 19.8,27.8" fill="none" stroke="#d5cef0" stroke-width="2.6" stroke-linecap="round" />
          <path d="M19,19 Q21.8,23.2 19.8,27.8" fill="none" stroke="#7d70ab" stroke-width="0.7" stroke-dasharray="1.5 1.5" stroke-linecap="round" />
        </svg>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";

type ResidentId =
  | "sponge"
  | "star"
  | "snail"
  | "fishCrate"
  | "fishBrown"
  | "fishCool"
  | "fishOffice"
  | "fishOrange"
  | "fishLounge"
  | "fishKevin";

type ResidentState = "walk" | "idle" | "hop" | "nap" | "sigh" | "toBuilding" | "entering" | "inside" | "exiting";
type BuildingId = "rock" | "moai" | "pineapple" | "krusty";

type Building = {
  id: BuildingId;
  width: number;
  height: number;
  doorX: number;
  doorOpen: number;
};

type Resident = {
  id: ResidentId;
  x: number;
  width: number;
  vx: number;
  speed: number;
  facing: 1 | -1;
  state: ResidentState;
  timer: number;
  emote: string;
  emoteTimer: number;
  chatCooldown: number;
  visitCooldown: number;
  targetBuilding: BuildingId | null;
  insideBuilding: BuildingId | null;
};

const STAGE_HEIGHT = 55;
const MAX_OUTSIDE = 4;
const stageRef = ref<HTMLDivElement | null>(null);
const stageWidth = ref(840);
let rafId: number | null = null;
let lastTime = 0;
let resizeObserver: ResizeObserver | null = null;

function sandTopY(x: number): number {
  const w = Math.max(200, stageWidth.value);
  const t = x / w;
  return 48 + Math.sin(t * Math.PI * 3.2 + 0.6) * 1.1 + Math.cos(t * Math.PI * 6.4) * 0.45;
}

const buildings = reactive<Building[]>([
  { id: "rock", width: 36, height: 28, doorX: 180, doorOpen: 0 },
  { id: "moai", width: 32, height: 38, doorX: 280, doorOpen: 0 },
  { id: "pineapple", width: 36, height: 43, doorX: 385, doorOpen: 0 },
  { id: "krusty", width: 56, height: 40, doorX: 790, doorOpen: 0 }
]);

function layoutBuildings() {
  const w = stageWidth.value;
  const krustyDoor = Math.max(w - 42, 180);
  const find = (id: BuildingId) => buildings.find((item) => item.id === id);

  const krusty = find("krusty");
  const pineapple = find("pineapple");
  const moai = find("moai");
  const rock = find("rock");

  if (krusty) krusty.doorX = krustyDoor;

  if (w >= 540) {
    if (rock) rock.doorX = Math.round(w * 0.24);
    if (moai) moai.doorX = Math.round(w * 0.35);
    if (pineapple) pineapple.doorX = Math.round(w * 0.46);
  } else {
    if (rock) rock.doorX = Math.round(Math.max(88, w * 0.22));
    if (moai) moai.doorX = Math.round(Math.max(132, w * 0.42));
    if (pineapple) pineapple.doorX = Math.round(Math.max(178, w * 0.62));
  }
}

function buildingStyle(building: Building) {
  const left = building.doorX - building.width / 2;
  const bottom = STAGE_HEIGHT - sandTopY(building.doorX) - 2.5;
  return {
    left: `${left.toFixed(1)}px`,
    bottom: `${bottom.toFixed(1)}px`,
    width: `${building.width}px`,
    height: `${building.height}px`
  };
}

function buildingOccupants(buildingId: BuildingId): number {
  return residents.filter((r) => r.insideBuilding === buildingId && r.state === "inside").length;
}

function outsideCount(): number {
  return residents.filter((r) => r.state !== "inside").length;
}

const sandBackPath = computed(() => {
  const w = stageWidth.value;
  const step = Math.max(12, Math.round(w / 48));
  const points: string[] = [`M0,${sandTopY(0).toFixed(2)}`];

  for (let x = step; x < w; x += step) {
    points.push(`L${x},${sandTopY(x).toFixed(2)}`);
  }

  points.push(`L${w},${sandTopY(w).toFixed(2)} L${w},${STAGE_HEIGHT} L0,${STAGE_HEIGHT} Z`);
  return points.join(" ");
});

const sandCrestPath = computed(() => {
  const w = stageWidth.value;
  const step = Math.max(12, Math.round(w / 48));
  const points: string[] = [`M0,${(sandTopY(0) + 0.5).toFixed(2)}`];

  for (let x = step; x < w; x += step) {
    points.push(`L${x},${(sandTopY(x) + 0.5).toFixed(2)}`);
  }

  points.push(`L${w},${(sandTopY(w) + 0.5).toFixed(2)}`);
  return points.join(" ");
});

const clouds = computed(() => {
  const w = stageWidth.value;
  const defs = [
    { ratio: 0.14, y: 12, scale: 0.88, color: "#c7eaff", center: "#eefaff", opacity: 0.72 },
    { ratio: 0.3, y: 10, scale: 0.8, color: "#ffe1ef", center: "#fff6fa", opacity: 0.6 },
    { ratio: 0.58, y: 13, scale: 0.82, color: "#d3f7d8", center: "#f2fff4", opacity: 0.58 },
    { ratio: 0.76, y: 11, scale: 0.86, color: "#fff0c9", center: "#fffbf0", opacity: 0.64 }
  ];

  return defs
    .filter((item) => item.ratio * w > 55)
    .map((item) => ({ ...item, x: Math.round(item.ratio * w) }));
});

const kelps = computed(() => {
  const w = stageWidth.value;
  const defs = [
    { ratio: 0.12, height: 22, width: 2.2, color: "#66c289", duration: 3.8, delay: 0 },
    { ratio: 0.135, height: 13, width: 1.8, color: "#85d4a0", duration: 3.1, delay: -0.9 },
    { ratio: 0.64, height: 19, width: 2.1, color: "#67be88", duration: 4.1, delay: -1.4 },
    { ratio: 0.8, height: 15, width: 1.9, color: "#7dd199", duration: 3.5, delay: -0.5 }
  ];

  return defs
    .filter((item) => item.ratio * w > 48)
    .map((item) => {
      const x = Math.round(item.ratio * w);
      const base = sandTopY(x) + 1.5;
      const top = base - item.height;
      const mid = base - item.height * 0.5;
      return {
        d: `M${x},${base.toFixed(1)} Q${x - 4},${(base - item.height * 0.35).toFixed(1)} ${x + 1},${mid.toFixed(1)} Q${x + 4},${(mid - item.height * 0.25).toFixed(1)} ${x},${top.toFixed(1)}`,
        color: item.color,
        width: item.width,
        duration: item.duration,
        delay: item.delay
      };
    });
});

const coralX = computed(() => Math.round(stageWidth.value * 0.72));

const sandSpecks = computed(() => {
  const w = stageWidth.value;
  const ratios = [0.16, 0.29, 0.42, 0.57, 0.68, 0.79, 0.88];
  return ratios.map((ratio, idx) => {
    const x = Math.round(ratio * w);
    const y = sandTopY(x) + (idx % 2 === 0 ? 3 : 4.6);
    return { x, y: Math.min(53.5, y), r: idx % 3 === 0 ? 1.15 : 0.9 };
  });
});

const bubbles = computed(() => [
  { right: "84px", width: "4px", height: "4px", animationDuration: "4.5s", animationDelay: "0s" },
  { right: "192px", width: "5px", height: "5px", animationDuration: "5.4s", animationDelay: "-1.8s" },
  { right: "345px", width: "3.5px", height: "3.5px", animationDuration: "4.1s", animationDelay: "-2.7s" },
  { right: "528px", width: "4.5px", height: "4.5px", animationDuration: "4.9s", animationDelay: "-1.1s" }
]);

const residents = reactive<Resident[]>([
  { id: "fishCrate", x: 90, width: 24, vx: 0, speed: 12, facing: 1, state: "idle", timer: 4.5, emote: "", emoteTimer: 0, chatCooldown: 7, visitCooldown: 12, targetBuilding: null, insideBuilding: null },
  { id: "fishBrown", x: 165, width: 25, vx: 17, speed: 17, facing: 1, state: "walk", timer: 3.4, emote: "", emoteTimer: 0, chatCooldown: 6, visitCooldown: 5, targetBuilding: null, insideBuilding: null },
  { id: "sponge", x: 245, width: 25, vx: 26, speed: 26, facing: 1, state: "walk", timer: 3.2, emote: "", emoteTimer: 0, chatCooldown: 5, visitCooldown: 4, targetBuilding: null, insideBuilding: null },
  { id: "fishLounge", x: 330, width: 38, vx: 0, speed: 5, facing: 1, state: "nap", timer: 6.5, emote: "", emoteTimer: 0, chatCooldown: 14, visitCooldown: 26, targetBuilding: null, insideBuilding: null },
  { id: "fishCool", x: 420, width: 25, vx: -16, speed: 16, facing: -1, state: "walk", timer: 4.0, emote: "", emoteTimer: 0, chatCooldown: 7, visitCooldown: 6, targetBuilding: null, insideBuilding: null },
  { id: "star", x: 495, width: 24, vx: -18, speed: 18, facing: -1, state: "walk", timer: 4.1, emote: "", emoteTimer: 0, chatCooldown: 6, visitCooldown: 7, targetBuilding: null, insideBuilding: null },
  { id: "fishOffice", x: 565, width: 26, vx: 22, speed: 22, facing: 1, state: "walk", timer: 3.6, emote: "", emoteTimer: 0, chatCooldown: 7, visitCooldown: 5, targetBuilding: null, insideBuilding: null },
  { id: "fishKevin", x: 635, width: 22, vx: -14, speed: 14, facing: -1, state: "walk", timer: 3.9, emote: "", emoteTimer: 0, chatCooldown: 7, visitCooldown: 7, targetBuilding: null, insideBuilding: null },
  { id: "snail", x: 695, width: 24, vx: -10, speed: 10, facing: -1, state: "walk", timer: 5.0, emote: "", emoteTimer: 0, chatCooldown: 8, visitCooldown: 11, targetBuilding: null, insideBuilding: null },
  { id: "fishOrange", x: 750, width: 25, vx: -19, speed: 19, facing: -1, state: "walk", timer: 3.8, emote: "", emoteTimer: 0, chatCooldown: 6, visitCooldown: 6, targetBuilding: null, insideBuilding: null }
]);

const EMOTES: Record<ResidentId, string[]> = {
  sponge: ["♪", "!", "✨"],
  star: ["?", "z", "♥"],
  snail: ["♪", "♥", "喵"],
  fishCrate: ["抖…", "啊!", "?!"],
  fishBrown: ["喝口水", "…", "嗯"],
  fishCool: ["…", "隨便", "哼"],
  fishOffice: ["開會", "忙", "唉"],
  fishOrange: ["？", "嘿", "哦"],
  fishLounge: ["z", "好累", "…"],
  fishKevin: ["哼!", "唉…", "笨蛋"]
};

const AFTER_BURGER_EMOTES: Record<ResidentId, string[]> = {
  sponge: ["🍔美味!", "好吃!"],
  star: ["🍔飽了!", "再一個"],
  snail: ["🍔喵~"],
  fishCrate: ["🍔壓壓驚"],
  fishBrown: ["🍔配飲料"],
  fishCool: ["🍔還行", "不錯"],
  fishOffice: ["🍔午休!"],
  fishOrange: ["🍔讚!"],
  fishLounge: ["🍔吃飽躺"],
  fishKevin: ["…真香", "🍔勉強"]
};

const BUILDING_PREFERENCES: Record<ResidentId, BuildingId[]> = {
  sponge: ["krusty", "krusty", "pineapple", "pineapple", "moai"],
  star: ["rock", "rock", "krusty", "krusty", "pineapple"],
  snail: ["pineapple", "pineapple", "rock"],
  fishCrate: ["rock", "krusty", "krusty"],
  fishBrown: ["krusty", "krusty", "moai"],
  fishCool: ["krusty", "krusty", "moai"],
  fishOffice: ["krusty", "krusty", "krusty", "moai"],
  fishOrange: ["krusty", "krusty", "pineapple"],
  fishLounge: ["rock", "krusty"],
  fishKevin: ["krusty", "krusty", "moai"]
};

function randomRange(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function pickFrom<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)]!;
}

function pickEmote(id: ResidentId) {
  return pickFrom(EMOTES[id]);
}

function findBuilding(id: BuildingId | null): Building | undefined {
  return id ? buildings.find((item) => item.id === id) : undefined;
}

function showEmote(resident: Resident, emote: string, duration = 1.6) {
  resident.emote = emote;
  resident.emoteTimer = duration;
}

function residentStyle(resident: Resident) {
  const footCenterX = resident.x + resident.width / 2;
  const bottomPx = STAGE_HEIGHT - sandTopY(footCenterX) - 2;

  return {
    bottom: `${bottomPx.toFixed(2)}px`,
    transform: `translate3d(${resident.x.toFixed(1)}px, 0, 0)`
  };
}

function svgFlipStyle(resident: Resident) {
  return {
    transform: `scaleX(${resident.facing})`
  };
}

function pokeResident(resident: Resident) {
  if (resident.state === "inside" || resident.state === "entering" || resident.state === "exiting") {
    return;
  }

  resident.targetBuilding = null;
  resident.state = resident.id === "fishKevin" ? "sigh" : resident.id === "fishLounge" ? "nap" : "hop";
  resident.timer = resident.id === "fishKevin" ? 1.1 : resident.id === "fishLounge" ? 2.5 : 0.7;
  showEmote(resident, pickEmote(resident.id), 1.4);
}

function exitBuilding(resident: Resident, force = false) {
  if (!force && outsideCount() >= MAX_OUTSIDE) {
    resident.timer = randomRange(2.0, 5.0);
    return;
  }

  const building = findBuilding(resident.insideBuilding);
  const visitedId = resident.insideBuilding;
  resident.insideBuilding = null;
  resident.targetBuilding = null;
  resident.state = "exiting";
  resident.timer = 0.48;
  resident.visitCooldown = randomRange(8, 15);

  if (building) {
    building.doorOpen = 0.65;
    resident.x = building.doorX - resident.width / 2;
  }

  if (visitedId === "krusty") {
    showEmote(resident, pickFrom(AFTER_BURGER_EMOTES[resident.id]), 2.0);
  } else {
    showEmote(resident, pickFrom(["出門", "♪", "哈囉"]), 1.4);
  }
}

function knockOnBuilding(building: Building) {
  building.doorOpen = 0.6;
  const occupant = residents.find((r) => r.state === "inside" && r.insideBuilding === building.id);
  if (!occupant) {
    return;
  }

  if (outsideCount() >= MAX_OUTSIDE) {
    // Keep strictly <= 4 outside: ask a currently roaming resident to head inside first
    const candidate = residents.find(
      (r) => r.state !== "inside" && r.state !== "entering" && r.state !== "exiting" && r.state !== "toBuilding"
    );
    if (candidate) {
      startVisit(candidate, building.id);
    }
    return;
  }

  exitBuilding(occupant);
}

function updateStageWidth() {
  if (!stageRef.value) {
    return;
  }

  stageWidth.value = Math.max(220, Math.round(stageRef.value.clientWidth));
  layoutBuildings();

  for (const resident of residents) {
    if (resident.state === "inside" && resident.insideBuilding) {
      const building = findBuilding(resident.insideBuilding);
      if (building) {
        resident.x = building.doorX - resident.width / 2;
      }
      continue;
    }

    const maxX = Math.max(48, stageWidth.value - resident.width - 10);
    if (resident.x > maxX) {
      resident.x = maxX;
    }
  }
}

function startVisit(resident: Resident, forcedBuildingId?: BuildingId) {
  const buildingId = forcedBuildingId ?? pickFrom(BUILDING_PREFERENCES[resident.id]);
  const building = findBuilding(buildingId);
  if (!building) {
    return false;
  }

  resident.targetBuilding = buildingId;
  resident.state = "toBuilding";
  const targetX = building.doorX - resident.width / 2;
  resident.facing = targetX >= resident.x ? 1 : -1;
  resident.vx = resident.facing * resident.speed * (buildingId === "krusty" ? 1.15 : 1.0);
  resident.timer = 18;
  if (buildingId === "krusty" && Math.random() < 0.7) {
    showEmote(resident, "想吃🍔", 1.5);
  }
  return true;
}

function chooseNextState(resident: Resident) {
  // Lounging fish mostly lies flat on the sand and naps, occasionally goes inside to rotate cast
  if (resident.id === "fishLounge") {
    if (resident.visitCooldown <= 0 && Math.random() < 0.35 && startVisit(resident)) {
      return;
    }

    const roll = Math.random();
    if (roll < 0.76) {
      resident.state = "nap";
      resident.vx = 0;
      resident.timer = randomRange(4.0, 8.0);
      if (Math.random() < 0.45) {
        showEmote(resident, pickEmote("fishLounge"), 1.8);
      }
    } else {
      resident.state = "walk";
      resident.facing = Math.random() < 0.5 ? 1 : -1;
      resident.vx = resident.facing * resident.speed;
      resident.timer = randomRange(2.2, 4.0);
    }
    return;
  }

  // Crate fish mostly sits nervously on his wooden crate, occasionally goes inside to rotate cast
  if (resident.id === "fishCrate") {
    if (resident.visitCooldown <= 0 && Math.random() < 0.35 && startVisit(resident)) {
      return;
    }

    const roll = Math.random();
    if (roll < 0.72) {
      resident.state = "idle";
      resident.vx = 0;
      resident.timer = randomRange(2.8, 5.4);
      if (Math.random() < 0.45) {
        showEmote(resident, pickEmote("fishCrate"), 1.4);
      }
    } else {
      resident.state = "walk";
      resident.facing = Math.random() < 0.5 ? 1 : -1;
      resident.vx = resident.facing * resident.speed;
      resident.timer = randomRange(1.8, 3.2);
    }
    return;
  }

  // Others love visiting houses or grabbing a Krabby Patty so the cast rotates nicely!
  const visitChance = outsideCount() >= MAX_OUTSIDE ? 0.48 : 0.3;
  if (resident.visitCooldown <= 0 && Math.random() < visitChance) {
    if (startVisit(resident)) {
      return;
    }
  }

  const roll = Math.random();

  if (resident.id === "sponge") {
    if (roll < 0.62) {
      resident.state = "walk";
      resident.facing = Math.random() < 0.5 ? 1 : -1;
      resident.vx = resident.facing * resident.speed * randomRange(0.85, 1.25);
      resident.timer = randomRange(2.4, 5.2);
    } else if (roll < 0.85) {
      resident.state = "idle";
      resident.vx = 0;
      resident.timer = randomRange(1.2, 2.2);
    } else {
      resident.state = "hop";
      resident.vx = 0;
      resident.timer = randomRange(0.9, 1.4);
      showEmote(resident, "♪", 1.3);
    }
    return;
  }

  if (resident.id === "star") {
    if (roll < 0.52) {
      resident.state = "walk";
      resident.facing = Math.random() < 0.5 ? 1 : -1;
      resident.vx = resident.facing * resident.speed * randomRange(0.8, 1.2);
      resident.timer = randomRange(2.8, 5.4);
    } else if (roll < 0.78) {
      resident.state = "nap";
      resident.vx = 0;
      resident.timer = randomRange(2.2, 4.0);
      showEmote(resident, "z", 2.0);
    } else {
      resident.state = "idle";
      resident.vx = 0;
      resident.timer = randomRange(1.5, 2.8);
    }
    return;
  }

  if (resident.id === "snail") {
    if (roll < 0.72) {
      resident.state = "walk";
      resident.facing = Math.random() < 0.5 ? 1 : -1;
      resident.vx = resident.facing * resident.speed * randomRange(0.75, 1.2);
      resident.timer = randomRange(3.5, 6.2);
    } else {
      resident.state = "idle";
      resident.vx = 0;
      resident.timer = randomRange(1.8, 3.2);
      if (Math.random() < 0.45) {
        showEmote(resident, "喵", 1.5);
      }
    }
    return;
  }

  if (resident.id === "fishKevin") {
    if (roll < 0.62) {
      resident.state = "walk";
      resident.facing = Math.random() < 0.5 ? 1 : -1;
      resident.vx = resident.facing * resident.speed * randomRange(0.8, 1.2);
      resident.timer = randomRange(2.8, 5.6);
    } else {
      resident.state = "sigh";
      resident.vx = 0;
      resident.timer = randomRange(1.8, 3.0);
      if (Math.random() < 0.55) {
        showEmote(resident, pickEmote("fishKevin"), 1.5);
      }
    }
    return;
  }

  // Image #1 standing fish (Brown, Cool, Office, Orange)
  if (roll < 0.74) {
    resident.state = "walk";
    resident.facing = Math.random() < 0.5 ? 1 : -1;
    resident.vx = resident.facing * resident.speed * randomRange(0.85, 1.2);
    resident.timer = randomRange(2.8, 5.8);
  } else {
    resident.state = "idle";
    resident.vx = 0;
    resident.timer = randomRange(1.4, 2.8);
    if (Math.random() < 0.42) {
      showEmote(resident, pickEmote(resident.id), 1.4);
    }
  }
}

function checkSocialInteraction() {
  for (let i = 0; i < residents.length; i += 1) {
    for (let j = i + 1; j < residents.length; j += 1) {
      const a = residents[i];
      const b = residents[j];

      if (!a || !b || a.chatCooldown > 0 || b.chatCooldown > 0) {
        continue;
      }

      if (a.state !== "walk" || b.state !== "walk") {
        continue;
      }

      const distance = Math.abs(a.x - b.x);
      if (distance < 32) {
        if (Math.random() < 0.55) {
          a.chatCooldown = randomRange(6, 10);
          b.chatCooldown = randomRange(6, 10);
          continue;
        }

        a.facing = a.x <= b.x ? 1 : -1;
        b.facing = a.x <= b.x ? -1 : 1;
        a.state = "idle";
        b.state = "idle";
        a.vx = 0;
        b.vx = 0;
        a.timer = 1.3;
        b.timer = 1.3;
        a.chatCooldown = randomRange(14, 22);
        b.chatCooldown = randomRange(14, 22);
        showEmote(a, pickEmote(a.id), 1.25);
        showEmote(b, pickEmote(b.id), 1.25);
      }
    }
  }
}

function step(timestamp: number) {
  if (!lastTime) {
    lastTime = timestamp;
  }

  const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
  lastTime = timestamp;

  for (const building of buildings) {
    if (building.doorOpen > 0) {
      building.doorOpen = Math.max(0, building.doorOpen - dt);
    }
  }

  const minX = 56;
  for (const resident of residents) {
    resident.timer -= dt;
    resident.chatCooldown = Math.max(0, resident.chatCooldown - dt);
    resident.visitCooldown = Math.max(0, resident.visitCooldown - dt);

    if (resident.emoteTimer > 0) {
      resident.emoteTimer -= dt;
      if (resident.emoteTimer <= 0) {
        resident.emote = "";
      }
    }

    if (resident.state === "walk") {
      resident.x += resident.vx * dt;
      const maxX = Math.max(minX + 10, stageWidth.value - resident.width - 10);

      if (resident.x <= minX) {
        resident.x = minX;
        resident.facing = 1;
        resident.vx = Math.abs(resident.vx);
      } else if (resident.x >= maxX) {
        resident.x = maxX;
        resident.facing = -1;
        resident.vx = -Math.abs(resident.vx);
      }

      if (resident.timer <= 0) {
        chooseNextState(resident);
      }
      continue;
    }

    if (resident.state === "toBuilding") {
      const building = findBuilding(resident.targetBuilding);
      if (!building) {
        chooseNextState(resident);
        continue;
      }

      const targetX = building.doorX - resident.width / 2;
      const diff = targetX - resident.x;

      if (Math.abs(diff) <= 3.5) {
        resident.x = targetX;
        resident.state = "entering";
        resident.timer = 0.48;
        resident.insideBuilding = building.id;
        building.doorOpen = 0.7;
        continue;
      }

      resident.facing = diff >= 0 ? 1 : -1;
      const move = Math.sign(diff) * Math.abs(resident.vx || resident.speed) * dt;
      resident.x = Math.abs(move) >= Math.abs(diff) ? targetX : resident.x + move;

      if (resident.timer <= 0) {
        resident.targetBuilding = null;
        chooseNextState(resident);
      }
      continue;
    }

    if (resident.state === "entering") {
      if (resident.timer <= 0) {
        resident.state = "inside";
        resident.timer =
          resident.insideBuilding === "krusty" ? randomRange(3.2, 5.8) : randomRange(2.4, 4.6);
      }
      continue;
    }

    if (resident.state === "inside") {
      if (resident.timer <= 0) {
        exitBuilding(resident);
      }
      continue;
    }

    if (resident.state === "exiting") {
      if (resident.timer <= 0) {
        resident.state = "walk";
        resident.facing = Math.random() < 0.5 ? -1 : 1;
        if (resident.x > stageWidth.value - 85) {
          resident.facing = -1;
        }
        resident.vx = resident.facing * resident.speed * randomRange(0.85, 1.15);
        resident.timer = randomRange(2.6, 5.2);
      }
      continue;
    }

    if (resident.timer <= 0) {
      chooseNextState(resident);
    }
  }

  checkSocialInteraction();
  rafId = window.requestAnimationFrame(step);
}

onMounted(() => {
  updateStageWidth();

  // Start with only MAX_OUTSIDE (4) residents outside; everyone else rests inside buildings
  const initialOutsideIds = new Set<ResidentId>(["sponge", "fishCool", "fishKevin", "fishBrown"]);
  const outsideResidents = residents.filter((r) => initialOutsideIds.has(r.id));
  const minX = 56;
  const usable = Math.max(180, stageWidth.value - minX - 80);

  outsideResidents.forEach((resident, index) => {
    resident.x = minX + ((index + 0.5) / outsideResidents.length) * usable;
    resident.state = "walk";
    resident.visitCooldown = randomRange(5, 11);
  });

  residents
    .filter((r) => !initialOutsideIds.has(r.id))
    .forEach((resident, index) => {
      const homeId = pickFrom(BUILDING_PREFERENCES[resident.id]);
      const building = findBuilding(homeId);
      resident.state = "inside";
      resident.insideBuilding = homeId;
      resident.targetBuilding = null;
      resident.vx = 0;
      resident.timer = 3 + index * 2.5 + randomRange(0, 2);
      if (building) {
        resident.x = building.doorX - resident.width / 2;
      }
    });

  if (stageRef.value && typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(updateStageWidth);
    resizeObserver.observe(stageRef.value);
  }

  const prefersReducedMotion =
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  if (!prefersReducedMotion) {
    rafId = window.requestAnimationFrame(step);
  }
});

onBeforeUnmount(() => {
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
  }
  resizeObserver?.disconnect();
});
</script>

<style scoped>
.bikini-stage {
  position: relative;
  width: 100%;
  max-width: 1120px;
  height: 55px;
  margin-right: -15px;
  overflow: hidden;
  user-select: none;
}

.bikini-stage__bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.bikini-stage__kelp {
  transform-box: fill-box;
  transform-origin: bottom center;
  animation: kelp-sway 3.8s ease-in-out infinite;
}

.bikini-stage__bubble {
  position: absolute;
  bottom: 9px;
  z-index: 1;
  border-radius: 50%;
  border: 1px solid rgb(118 198 232 / 75%);
  background: rgb(255 255 255 / 55%);
  pointer-events: none;
  animation: bubble-rise 4.5s ease-in infinite;
}

.bikini-building {
  position: absolute;
  z-index: 1;
  font-size: 0;
  line-height: 0;
  cursor: pointer;
  transform-origin: bottom center;
  transition: filter 0.2s ease;
}

.bikini-building svg {
  display: block;
}

.bikini-building:hover {
  filter: brightness(1.04);
}

.bikini-building__door {
  transition: fill 0.22s ease;
}

.bikini-building__badge {
  position: absolute;
  top: -3px;
  left: 50%;
  z-index: 4;
  padding: 0 4px;
  font-size: 9px;
  font-weight: 700;
  line-height: 13px;
  color: #8f3b1e;
  background: rgb(255 248 220 / 95%);
  border: 1px solid rgb(224 148 80 / 70%);
  border-radius: 999px;
  box-shadow: 0 1px 3px rgb(15 23 42 / 12%);
  transform: translateX(-50%);
  pointer-events: none;
  white-space: nowrap;
  animation: badge-float 1.8s ease-in-out infinite;
}

.bikini-building__badge--home {
  color: #36627a;
  background: rgb(255 255 255 / 92%);
  border-color: rgb(140 202 228 / 70%);
}

.bikini-resident {
  position: absolute;
  left: 0;
  z-index: 3;
  font-size: 0;
  line-height: 0;
  cursor: pointer;
  transform-origin: bottom center;
  will-change: transform;
}

.bikini-resident--inside {
  opacity: 0;
  pointer-events: none;
}

.bikini-resident.is-entering .bikini-resident__sprite {
  animation: enter-door 0.48s ease-in forwards;
}

.bikini-resident.is-exiting .bikini-resident__sprite {
  animation: exit-door 0.48s ease-out forwards;
}

.bikini-resident__shadow {
  position: absolute;
  bottom: -1px;
  left: 50%;
  width: 18px;
  height: 4px;
  border-radius: 50%;
  background: rgb(140 108 38 / 28%);
  transform: translateX(-50%);
  pointer-events: none;
}

.bikini-resident--fishLounge .bikini-resident__shadow {
  width: 34px;
}

.bikini-resident--fishCrate .bikini-resident__shadow {
  width: 24px;
}

.bikini-resident--snail .bikini-resident__shadow {
  width: 22px;
}

.bikini-resident--hop .bikini-resident__shadow {
  animation: shadow-hop 0.36s ease-in-out infinite;
}

.bikini-resident__sprite {
  position: relative;
  z-index: 1;
  display: block;
  font-size: 0;
  line-height: 0;
  transform-origin: bottom center;
}

.bikini-resident__svg {
  display: block;
  overflow: visible;
}

.bikini-resident__emote {
  position: absolute;
  top: -12px;
  left: 50%;
  z-index: 4;
  padding: 0 4px;
  font-size: 10px;
  font-weight: 700;
  line-height: 13px;
  color: #2f6c8a;
  background: rgb(255 255 255 / 94%);
  border: 1px solid rgb(140 202 228 / 75%);
  border-radius: 999px;
  box-shadow: 0 1px 4px rgb(15 23 42 / 10%);
  transform: translateX(-50%);
  pointer-events: none;
  white-space: nowrap;
  animation: emote-pop 0.25s ease-out;
}

.bikini-resident--walk .bikini-resident__sprite,
.bikini-resident--toBuilding .bikini-resident__sprite {
  animation: waddle 0.54s ease-in-out infinite;
}

.bikini-resident--fishCool.bikini-resident--walk .bikini-resident__sprite,
.bikini-resident--fishCool.bikini-resident--toBuilding .bikini-resident__sprite {
  animation: cool-stride 0.68s ease-in-out infinite;
}

.bikini-resident--fishKevin.bikini-resident--walk .bikini-resident__sprite,
.bikini-resident--fishKevin.bikini-resident--toBuilding .bikini-resident__sprite {
  animation: kevin-stomp 0.62s ease-in-out infinite;
}

.bikini-resident--fishCrate.bikini-resident--idle .bikini-resident__sprite {
  animation: crate-shiver 2.2s ease-in-out infinite;
}

.bikini-resident--fishLounge .bikini-resident__sprite {
  animation: breathe-flat 2.8s ease-in-out infinite;
}

.bikini-resident--snail.bikini-resident--walk .bikini-resident__sprite,
.bikini-resident--snail.bikini-resident--toBuilding .bikini-resident__sprite {
  animation: glide 0.9s ease-in-out infinite;
}

.bikini-resident--hop .bikini-resident__sprite {
  animation: hop 0.36s ease-in-out infinite;
}

.bikini-resident--nap:not(.bikini-resident--fishLounge) .bikini-resident__sprite {
  transform: rotate(-8deg);
  animation: breathe 2.2s ease-in-out infinite;
}

.bikini-resident--sigh .bikini-resident__sprite {
  animation: sigh-slump 1.5s ease-in-out infinite;
}

.bikini-resident--walk .bikini-limb--left,
.bikini-resident--toBuilding .bikini-limb--left {
  transform-box: fill-box;
  transform-origin: top center;
  animation: step-left 0.54s ease-in-out infinite;
}

.bikini-resident--walk .bikini-limb--right,
.bikini-resident--toBuilding .bikini-limb--right {
  transform-box: fill-box;
  transform-origin: top center;
  animation: step-right 0.54s ease-in-out infinite;
}

.bikini-resident--walk .bikini-arm--right,
.bikini-resident--toBuilding .bikini-arm--right,
.bikini-resident--hop .bikini-arm--right {
  transform-box: fill-box;
  transform-origin: bottom left;
  animation: wave 0.75s ease-in-out infinite;
}

.bikini-resident--fishKevin.bikini-resident--walk .bikini-arm--right,
.bikini-resident--fishKevin.bikini-resident--toBuilding .bikini-arm--right {
  animation: none;
}

@keyframes enter-door {
  from {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
  to {
    opacity: 0;
    transform: scale(0.45) translateY(-3px);
  }
}

@keyframes exit-door {
  from {
    opacity: 0;
    transform: scale(0.45) translateY(-3px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

@keyframes badge-float {
  0%,
  100% {
    transform: translateX(-50%) translateY(0);
  }
  50% {
    transform: translateX(-50%) translateY(-2px);
  }
}

@keyframes kelp-sway {
  0%,
  100% {
    transform: rotate(-4deg);
  }
  50% {
    transform: rotate(5deg);
  }
}

@keyframes bubble-rise {
  0% {
    opacity: 0;
    transform: translate(0, 0) scale(0.7);
  }
  15% {
    opacity: 0.8;
  }
  85% {
    opacity: 0.65;
  }
  100% {
    opacity: 0;
    transform: translate(-5px, -42px) scale(1.1);
  }
}

@keyframes waddle {
  0%,
  100% {
    transform: translateY(0) rotate(-2deg);
  }
  50% {
    transform: translateY(-1px) rotate(2deg);
  }
}

@keyframes cool-stride {
  0%,
  100% {
    transform: translateY(0) rotate(-1deg);
  }
  50% {
    transform: translateY(-1px) rotate(1deg);
  }
}

@keyframes kevin-stomp {
  0%,
  100% {
    transform: translateY(0) rotate(-1.5deg);
  }
  50% {
    transform: translateY(-1.5px) rotate(1.5deg);
  }
}

@keyframes crate-shiver {
  0%,
  90%,
  100% {
    transform: translateX(0);
  }
  92%,
  96% {
    transform: translateX(-0.8px);
  }
  94%,
  98% {
    transform: translateX(0.8px);
  }
}

@keyframes breathe-flat {
  0%,
  100% {
    transform: scaleY(1);
  }
  50% {
    transform: scaleY(0.95);
  }
}

@keyframes glide {
  0%,
  100% {
    transform: scaleX(1) scaleY(1);
  }
  50% {
    transform: scaleX(1.05) scaleY(0.96);
  }
}

@keyframes hop {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-5px);
  }
}

@keyframes shadow-hop {
  0%,
  100% {
    opacity: 1;
    transform: translateX(-50%) scaleX(1);
  }
  50% {
    opacity: 0.5;
    transform: translateX(-50%) scaleX(0.68);
  }
}

@keyframes breathe {
  0%,
  100% {
    transform: rotate(-8deg) scaleY(1);
  }
  50% {
    transform: rotate(-8deg) scaleY(0.95);
  }
}

@keyframes sigh-slump {
  0%,
  100% {
    transform: translateY(0) scaleY(1);
  }
  45% {
    transform: translateY(1.2px) scaleY(0.94);
  }
}

@keyframes step-left {
  0%,
  100% {
    transform: rotate(-10deg);
  }
  50% {
    transform: rotate(10deg);
  }
}

@keyframes step-right {
  0%,
  100% {
    transform: rotate(10deg);
  }
  50% {
    transform: rotate(-10deg);
  }
}

@keyframes wave {
  0%,
  100% {
    transform: rotate(0deg);
  }
  50% {
    transform: rotate(14deg);
  }
}

@keyframes emote-pop {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(3px) scale(0.75);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0) scale(1);
  }
}

@media (max-width: 560px) {
  .bikini-stage {
    display: none;
  }
}
</style>
