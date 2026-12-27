/** 四個 app 都用這一份設定。少了任何一項，畫面上就可能同時有兩份 Vue 或兩份 Pinia。 */
export const sharedPackages = {
  vue: { singleton: true },
  pinia: { singleton: true },
  'vue-router': { singleton: true },
  'element-plus': { singleton: true },
}
