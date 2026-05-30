import { configureStore } from "@reduxjs/toolkit";
import { authApi } from "@/store/api/authApi";
import authReducer from "@/store/slices/authSlice";

export function makeStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      [authApi.reducerPath]: authApi.reducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(authApi.middleware),
  });
}
