import { createSlice } from "@reduxjs/toolkit";

const lockSlice = createSlice({
  name: "locks",
  initialState: {
    matchLocks: {},
    marketLocks: {},
    fancyLocks: {},
    ready: false,
  },
  reducers: {
    setMatchLocks: (state, action) => {
      state.matchLocks = action.payload;
      state.ready = true;
    },

    setMarketLocks: (state, action) => {
      const { matchId, data } = action.payload;
      state.marketLocks[matchId] = data;
    },

    setFancyLocks: (state, action) => {
      const { matchId, data } = action.payload;
      state.fancyLocks[matchId] = data;
    },
  },
});

export const { setMatchLocks, setMarketLocks, setFancyLocks } =
  lockSlice.actions;

export default lockSlice.reducer;
