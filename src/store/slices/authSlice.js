import { createSlice } from "@reduxjs/toolkit";
import { clearAuthTokens } from "@/lib/auth/token";

const initialState = {
  user: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials(state, action) {
      state.user = action.payload.user;
    },
    clearCredentials(state) {
      state.user = null;
      clearAuthTokens();
    },
  },
});

export const { setCredentials, clearCredentials } = authSlice.actions;
export default authSlice.reducer;
