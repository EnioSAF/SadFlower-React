import { configureStore } from "@reduxjs/toolkit";
import sadGotchu from "./sadgotchuSlice";

const store = configureStore({
    reducer: { sadGotchu },
});

export default store;
