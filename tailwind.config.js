import defaultTheme from "tailwindcss/defaultTheme";
import forms from "@tailwindcss/forms";

/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php",
        "./storage/framework/views/*.php",
        "./resources/views/**/*.blade.php",
        "./resources/js/**/*.jsx",
    ],

    theme: {
        extend: {
            fontFamily: {
                sans: ["Figtree", ...defaultTheme.fontFamily.sans],
            },
            colors: {
                primary: "#4239AA",
                secondary: "#ffd900",
                black1: "#000000",
                white1: "#ffffff",
                green1: "#0be102",
                green2: "#029E40",
                red1: "#ff0000",
                red2: "#AB0000",
            },
        },
    },

    plugins: [forms],
};
