// Ported from btriapitsyn/openchamber (MIT License)

export interface OpenChamberThemePreset {
  id: string;
  name: string;
  variant: 'light' | 'dark';
  description: string;
  colors: {
    primary: { base: string; hover?: string; active?: string; muted?: string; [k: string]: unknown };
    surface: { background: string; foreground: string; muted: string; mutedForeground: string; elevated: string; overlay?: string; subtle?: string; [k: string]: unknown };
    interactive: { border: string; selection: string; borderHover?: string; borderFocus?: string; focus?: string; focusRing?: string; hover?: string; active?: string; [k: string]: unknown };
    status: { error: string; errorBackground?: string; warning: string; warningBackground?: string; success: string; successBackground?: string; info: string; infoBackground?: string; [k: string]: unknown };
    syntax: {
      base: { background: string; comment: string; keyword: string; string: string; number: string; function: string; variable: string; type: string; operator: string; [k: string]: unknown };
      highlights?: { diffAdded?: string; diffAddedBackground?: string; diffRemoved?: string; diffRemovedBackground?: string; [k: string]: unknown };
      [k: string]: unknown;
    };
    chat?: { userMessageBackground?: string; divider?: string; background?: string; [k: string]: unknown };
    markdown?: { link?: string; linkHover?: string; inlineCode?: string; inlineCodeBackground?: string; blockquote?: string; blockquoteBorder?: string; [k: string]: unknown };
    tools?: { border?: string; icon?: string; title?: string; description?: string; edit?: { addedBackground?: string; removedBackground?: string; [k: string]: unknown }; [k: string]: unknown };
    [k: string]: unknown;
  };
}

export const OPENCHAMBER_THEMES: OpenChamberThemePreset[] = [
  {
    "id": "jetbrains-light",
    "name": "JetBrains",
    "variant": "light",
    "description": "JetBrains IDE-inspired colors for OpenChamber - light variant",
    "colors": {
      "primary": {
        "base": "#195ce3",
        "hover": "#2D61F0",
        "active": "#0055FF",
        "muted": "#3573F080"
      },
      "surface": {
        "background": "#FFF",
        "foreground": "#2f3134",
        "muted": "#f9f9f9",
        "mutedForeground": "#696a6f",
        "elevated": "#f5f5f5",
        "overlay": "#00000025",
        "subtle": "#f5f8fd"
      },
      "interactive": {
        "border": "#dde0eadc",
        "selection": "#DFE1E5",
        "borderHover": "#aeb3c2ad",
        "borderFocus": "#0055FF",
        "focus": "#0055FF",
        "focusRing": "#0055FF40",
        "cursor": "#000000",
        "hover": "#0000000a",
        "active": "#00000014"
      },
      "status": {
        "error": "#CE0606",
        "errorBackground": "#FFE8E8",
        "errorBorder": "#CF5B56",
        "warning": "#9d620a",
        "warningBackground": "#FFF8DC",
        "warningBorder": "#9d620a",
        "success": "#077D18",
        "successBackground": "#E9F5E6",
        "successBorder": "#55A76A",
        "info": "#29769f",
        "infoBackground": "#E7F4FB",
        "infoBorder": "#29769f"
      },
      "syntax": {
        "base": {
          "background": "#fcfcfc",
          "comment": "#8C8C8C",
          "keyword": "#0033B3",
          "string": "#067D17",
          "number": "#1750EB",
          "function": "#00627A",
          "variable": "#45474b",
          "type": "#A04908",
          "operator": "#45474b"
        },
        "tokens": {
          "stringEscape": "#0037A6",
          "keywordImport": "#0033B3",
          "functionBuiltin": "#C27203",
          "variableProperty": "#871094",
          "variableGlobal": "#1C5DFE",
          "parameter": "#007E8A",
          "interface": "#835DDA",
          "className": "#00627A",
          "struct": "#A04908",
          "enum": "#A04908",
          "typeParameter": "#007E8A",
          "constant": "#871094",
          "punctuation": "#45474b",
          "tagAttribute": "#9E880D",
          "decorator": "#9E880D",
          "namespace": "#45474b",
          "module": "#835DDA",
          "label": "#C27203",
          "macro": "#C27203",
          "preprocessor": "#C27203",
          "url": "#00627A",
          "exception": "#1C5DFE"
        },
        "highlights": {
          "diffAdded": "#077D18",
          "diffAddedBackground": "#BEE6BE",
          "diffRemoved": "#FF0000",
          "diffRemovedBackground": "#FFD5CC",
          "diffModified": "#0133B3",
          "diffModifiedBackground": "#DDE8FF"
        }
      },
      "pr": {
        "open": "#369650",
        "merged": "#834DF0",
        "closed": "#E55765"
      },
      "chat": {
        "userMessageBackground": "#e7edfb",
        "divider": "#E1E4EB",
        "background": "#FFF"
      },
      "markdown": {
        "link": "#006DCC",
        "linkHover": "#336ee7",
        "inlineCode": "#067D17",
        "inlineCodeBackground": "#fcfcfc",
        "blockquote": "#757575",
        "blockquoteBorder": "#E1E4EB",
        "listMarker": "#9E880D99",
        "italic": "#2f3134"
      },
      "tools": {
        "border": "#aeb3c247",
        "icon": "#696a6f",
        "title": "#2f3134",
        "description": "#696a6f",
        "edit": {
          "addedBackground": "#BEE6BE50",
          "removedBackground": "#FFD5CC50",
          "lineNumber": "#696a6f"
        }
      }
    }
  },
  {
    "id": "openchamber-dark",
    "name": "OpenChamber",
    "variant": "dark",
    "description": "The OpenChamber signature - Vitesse syntax over OpenCode-deep neutrals with Flexoki accents, harmonized in OKLCH (dark variant)",
    "colors": {
      "primary": {
        "base": "#da7c47",
        "hover": "#eb8c57",
        "active": "#fd9b66",
        "muted": "#da7c4780"
      },
      "surface": {
        "background": "#120f0e",
        "foreground": "#ebe7dc",
        "muted": "#0e0c0b",
        "mutedForeground": "#9a978d",
        "elevated": "#1b1918",
        "subtle": "#171616"
      },
      "interactive": {
        "border": "#242323bf",
        "selection": "#c8c6c52b",
        "borderHover": "#504e4c",
        "focusRing": "#da7c4755",
        "hover": "#ffffff0f",
        "active": "#ffffff1a"
      },
      "status": {
        "error": "#da5b4a",
        "warning": "#c67f13",
        "success": "#76ad4f",
        "info": "#479fe6"
      },
      "syntax": {
        "base": {
          "background": "#100e0d",
          "comment": "#7d917d",
          "keyword": "#34983a",
          "string": "#d58373",
          "number": "#279e93",
          "function": "#78a952",
          "variable": "#c69457",
          "type": "#479cb1",
          "operator": "#da6b6d"
        },
        "tokens": {
          "commentDoc": "#7a8e7a",
          "stringEscape": "#dcd7c6",
          "variableProperty": "#bda94a",
          "className": "#8590d6",
          "punctuation": "#908b7e"
        },
        "highlights": {
          "diffAdded": "#4d934e",
          "diffRemoved": "#e0605c",
          "diffModified": "#5d99a9"
        }
      },
      "pr": {
        "open": "#93a233",
        "blocked": "#da7c47",
        "merged": "#9988e5"
      },
      "chat": {
        "userMessageBackground": "#2d1c12",
        "divider": "#302e2b",
        "background": "#120f0e"
      },
      "markdown": {
        "link": "#5d99a9",
        "linkHover": "#6ba7b8",
        "inlineCode": "#99b985",
        "inlineCodeBackground": "#171616",
        "blockquote": "#949187",
        "blockquoteBorder": "#302e2b",
        "listMarker": "#4d934e99",
        "italic": "#ebe7dc"
      },
      "tools": {
        "border": "#302e2b73",
        "icon": "#949187",
        "title": "#ebe7dc",
        "description": "#949187",
        "edit": {
          "addedBackground": "#4d934e25",
          "removedBackground": "#e0605c25",
          "lineNumber": "#949187"
        }
      }
    }
  },
  {
    "id": "openchamber-light",
    "name": "OpenChamber",
    "variant": "light",
    "description": "The OpenChamber signature - Vitesse syntax on warm paper with Flexoki accents, harmonized in OKLCH (light variant)",
    "colors": {
      "primary": {
        "base": "#b35017",
        "hover": "#9a4310",
        "active": "#85390c",
        "muted": "#b3501780"
      },
      "surface": {
        "background": "#fdfcfa",
        "foreground": "#262521",
        "muted": "#f7f6f4",
        "mutedForeground": "#696960",
        "elevated": "#f3f2f0",
        "overlay": "#39393420"
      },
      "interactive": {
        "border": "#e5e1debf",
        "selection": "#26252120",
        "borderHover": "#cbc7c2",
        "focusRing": "#b3501755",
        "cursor": "#393a34",
        "hover": "#0000000a",
        "active": "#00000014"
      },
      "status": {
        "error": "#b7493f",
        "warning": "#886914",
        "success": "#517734",
        "successForeground": "#ffffff",
        "info": "#2c6ebd"
      },
      "syntax": {
        "base": {
          "background": "#faf9f7",
          "comment": "#6c826c",
          "keyword": "#15764e",
          "string": "#c25f4b",
          "number": "#177b8f",
          "function": "#4e8b18",
          "variable": "#bb782a",
          "type": "#0e8294",
          "operator": "#b94d50"
        },
        "tokens": {
          "stringEscape": "#393a32",
          "variableProperty": "#9a8402",
          "className": "#5567b6",
          "punctuation": "#6b6b61",
          "url": "#136aad"
        },
        "highlights": {
          "diffAdded": "#1f8a36",
          "diffRemoved": "#c4413b",
          "diffModified": "#2d7d8c",
          "diffModifiedBackground": "#2d7d8c20"
        }
      },
      "pr": {
        "blocked": "#b35017",
        "merged": "#795cbc"
      },
      "chat": {
        "userMessageBackground": "#f3e9e3",
        "divider": "#d8d5d0",
        "background": "#fdfcfa"
      },
      "markdown": {
        "link": "#2d7d8c",
        "linkHover": "#296aa3",
        "inlineCode": "#32613c",
        "inlineCodeBackground": "#ecebe7",
        "blockquote": "#6b6b63",
        "blockquoteBorder": "#d8d5d0",
        "listMarker": "#1e754f99",
        "italic": "#262521"
      },
      "tools": {
        "border": "#d8d5d073",
        "icon": "#696960",
        "title": "#262521",
        "description": "#696960",
        "edit": {
          "addedBackground": "#1f8a3625",
          "removedBackground": "#c4413b25",
          "lineNumber": "#696960"
        }
      }
    }
  },
  {
    "id": "jetbrains-dark",
    "name": "JetBrains",
    "variant": "dark",
    "description": "JetBrains IDE-inspired colors for OpenChamber - dark variant",
    "colors": {
      "primary": {
        "base": "#6796f5",
        "foreground": "#1E1F22",
        "hover": "#70AEFF",
        "active": "#5594FA",
        "muted": "#6796f580"
      },
      "surface": {
        "background": "#1E1F22",
        "foreground": "#f6f8fc",
        "muted": "#18191b",
        "mutedForeground": "#90939a",
        "elevated": "#27282b",
        "overlay": "#00000080",
        "subtle": "#28292c"
      },
      "interactive": {
        "border": "#303238b8",
        "selection": "#43454A",
        "borderHover": "#4B5059",
        "focusRing": "#6796f550",
        "cursor": "#CED0D6",
        "hover": "#ffffff0f",
        "active": "#ffffff1a"
      },
      "status": {
        "error": "#FA6675",
        "errorForeground": "#1E1F22",
        "errorBackground": "#402929",
        "errorBorder": "#FA6675",
        "warning": "#F2C55C",
        "warningForeground": "#1E1F22",
        "warningBackground": "#665014",
        "warningBorder": "#F2C55C",
        "success": "#639d69",
        "successForeground": "#1E1F22",
        "successBackground": "#253627",
        "successBorder": "#639d69",
        "info": "#4199c8",
        "infoForeground": "#1E1F22",
        "infoBackground": "#243846",
        "infoBorder": "#4199c8"
      },
      "syntax": {
        "base": {
          "background": "#1b1c1f",
          "comment": "#7A7E85",
          "keyword": "#CF8E6D",
          "string": "#6AAB73",
          "number": "#2AACB8",
          "function": "#6AA2D7",
          "variable": "#e5e7eb",
          "type": "#A6BB77",
          "operator": "#e5e7eb"
        },
        "tokens": {
          "commentDoc": "#5F826B",
          "stringEscape": "#CF8E6D",
          "keywordImport": "#CF8E6D",
          "functionBuiltin": "#D5A563",
          "variableProperty": "#C77DBB",
          "variableGlobal": "#E59EAE",
          "parameter": "#3CACAC",
          "interface": "#8D91DC",
          "className": "#57AAF7",
          "struct": "#A6BB77",
          "enum": "#A6BB77",
          "typeParameter": "#3CACAC",
          "constant": "#C77DBB",
          "punctuation": "#e5e7eb",
          "tag": "#D5B778",
          "tagAttribute": "#B3AE60",
          "decorator": "#B3AE60",
          "namespace": "#e5e7eb",
          "module": "#8D91DC",
          "label": "#D5A563",
          "macro": "#D5A563",
          "preprocessor": "#D5A563",
          "url": "#57AAF7",
          "exception": "#E59EAE"
        },
        "highlights": {
          "diffAdded": "#549159",
          "diffAddedBackground": "#294436",
          "diffRemoved": "#F75464",
          "diffRemovedBackground": "#45302B",
          "diffModified": "#70AEFF",
          "diffModifiedBackground": "#243C63"
        }
      },
      "pr": {
        "open": "#5FAD65",
        "blocked": "#D99A54",
        "merged": "#A571E6",
        "closed": "#DB5C5C"
      },
      "chat": {
        "userMessageBackground": "#252d3f",
        "divider": "#303238",
        "background": "#1E1F22"
      },
      "markdown": {
        "link": "#56A8F5",
        "linkHover": "#6796f5",
        "inlineCode": "#6AAB73",
        "inlineCodeBackground": "#1b1c1f",
        "blockquote": "#84888e",
        "blockquoteBorder": "#303238",
        "listMarker": "#B3AE6099",
        "italic": "#f6f8fc"
      },
      "tools": {
        "border": "#303238a1",
        "icon": "#999ca4",
        "title": "#f6f8fc",
        "description": "#999ca4",
        "edit": {
          "addedBackground": "#29443640",
          "removedBackground": "#45302B40",
          "lineNumber": "#999ca4"
        }
      }
    }
  },
  {
    "id": "flexoki-light",
    "name": "Flexoki",
    "variant": "light",
    "description": "An inky color scheme for prose and code - light variant",
    "colors": {
      "primary": {
        "base": "#b54f14",
        "foreground": "#fffdf4",
        "hover": "#a74912",
        "active": "#984211",
        "muted": "#b54f1480"
      },
      "surface": {
        "background": "#fffdf4",
        "foreground": "#32302a",
        "muted": "#f9f7ee",
        "mutedForeground": "#6a6962",
        "elevated": "#f5f3ea",
        "overlay": "#100F0F20",
        "subtle": "#f7f4ec"
      },
      "interactive": {
        "border": "#e6e4db",
        "selection": "#76736f30",
        "borderHover": "#CECDC3",
        "focusRing": "#b54f1440",
        "cursor": "#100F0F",
        "hover": "#0000000a",
        "active": "#00000014"
      },
      "status": {
        "error": "#AF3029",
        "errorForeground": "#fffdf4",
        "errorBackground": "#D14D4120",
        "errorBorder": "#D14D4150",
        "warning": "#b54f14",
        "warningForeground": "#fffdf4",
        "warningBackground": "#DA702C20",
        "warningBorder": "#DA702C50",
        "success": "#5e760a",
        "successForeground": "#fffdf4",
        "successBackground": "#879A3920",
        "successBorder": "#879A3950",
        "info": "#205EA6",
        "infoForeground": "#fffdf4",
        "infoBackground": "#4385BE20",
        "infoBorder": "#4385BE50"
      },
      "syntax": {
        "base": {
          "background": "#fcfaf1",
          "comment": "#6F6E69",
          "keyword": "#205EA6",
          "string": "#24837B",
          "number": "#5E409D",
          "function": "#BC5215",
          "variable": "#494741",
          "type": "#AD8301",
          "operator": "#AF3029"
        },
        "tokens": {
          "commentDoc": "#B7B5AC",
          "method": "#66800B",
          "variableProperty": "#205EA6",
          "variableOther": "#66800B",
          "variableGlobal": "#A02F6F",
          "variableLocal": "#E6E4D9",
          "className": "#BC5215",
          "typeParameter": "#BC5215",
          "boolean": "#AD8301",
          "constant": "#494741",
          "jsxTag": "#A02F6F",
          "tagAttribute": "#AD8301",
          "decorator": "#AD8301",
          "label": "#A02F6F",
          "preprocessor": "#A02F6F",
          "url": "#205EA6",
          "key": "#BC5215",
          "exception": "#A02F6F"
        },
        "highlights": {
          "diffAdded": "#66800B",
          "diffRemoved": "#AF3029",
          "diffModified": "#205EA6"
        }
      },
      "pr": {
        "merged": "#5E409D"
      },
      "chat": {
        "userMessageBackground": "#f5e9dd",
        "divider": "#DAD8CE",
        "background": "#fffdf4"
      },
      "markdown": {
        "link": "#205EA6",
        "linkHover": "#3c78ac",
        "inlineCode": "#0A6961",
        "inlineCodeBackground": "#fcfaf1",
        "blockquote": "#6F6E69",
        "blockquoteBorder": "#DAD8CE",
        "listMarker": "#AD830199",
        "italic": "#32302a"
      },
      "tools": {
        "border": "#b4b2a948",
        "icon": "#6a6962",
        "title": "#32302a",
        "description": "#6a6962",
        "edit": {
          "addedBackground": "#66800B25",
          "removedBackground": "#AF302925",
          "lineNumber": "#6a6962"
        }
      }
    }
  },
  {
    "id": "flexoki-dark",
    "name": "Flexoki",
    "variant": "dark",
    "description": "An inky color scheme for prose and code - dark variant",
    "colors": {
      "primary": {
        "base": "#DA702C",
        "foreground": "#171515",
        "hover": "#DA702C",
        "active": "#F9AE77",
        "muted": "#DA702C80"
      },
      "surface": {
        "background": "#171515",
        "foreground": "#eeece3",
        "muted": "#121111",
        "mutedForeground": "#8b8a83",
        "elevated": "#201e1e",
        "overlay": "#00000080",
        "subtle": "#1e1d1c"
      },
      "interactive": {
        "border": "#2b2a28d4",
        "selection": "#f4f4f41f",
        "borderHover": "#403E3C",
        "focusRing": "#DA702C50",
        "cursor": "#dedcd3",
        "hover": "#ffffff0f",
        "active": "#ffffff1a"
      },
      "status": {
        "error": "#d76459",
        "errorForeground": "#171515",
        "errorBackground": "#AF302920",
        "errorBorder": "#AF302950",
        "warning": "#DA702C",
        "warningForeground": "#171515",
        "warningBackground": "#BC521520",
        "warningBorder": "#BC521550",
        "success": "#A0AF54",
        "successForeground": "#171515",
        "successBackground": "#66800B20",
        "successBorder": "#66800B50",
        "info": "#4d8cc1",
        "infoForeground": "#171515",
        "infoBackground": "#205EA620",
        "infoBorder": "#205EA650"
      },
      "syntax": {
        "base": {
          "background": "#151313",
          "comment": "#878580",
          "keyword": "#4385BE",
          "string": "#3AA99F",
          "number": "#8B7EC8",
          "function": "#DA702C",
          "variable": "#dedcd3",
          "type": "#D0A215",
          "operator": "#D14D41"
        },
        "tokens": {
          "commentDoc": "#575653",
          "method": "#879A39",
          "variableProperty": "#4385BE",
          "variableOther": "#879A39",
          "variableGlobal": "#CE5D97",
          "variableLocal": "#282726",
          "className": "#DA702C",
          "typeParameter": "#DA702C",
          "boolean": "#D0A215",
          "constant": "#dedcd3",
          "jsxTag": "#CE5D97",
          "tagAttribute": "#D0A215",
          "decorator": "#D0A215",
          "label": "#CE5D97",
          "preprocessor": "#CE5D97",
          "url": "#4385BE",
          "key": "#DA702C",
          "exception": "#CE5D97"
        },
        "highlights": {
          "diffAdded": "#879A39",
          "diffRemoved": "#D14D41",
          "diffModified": "#4385BE"
        }
      },
      "pr": {
        "merged": "#8B7EC8"
      },
      "chat": {
        "userMessageBackground": "#312017",
        "divider": "#343331ec",
        "background": "#171515"
      },
      "markdown": {
        "link": "#4d8cc1",
        "linkHover": "#5383ba",
        "inlineCode": "#A0AF53",
        "inlineCodeBackground": "#151313",
        "blockquote": "#878580",
        "blockquoteBorder": "#343331ec",
        "listMarker": "#D0A21599",
        "italic": "#eeece3"
      },
      "tools": {
        "border": "#42403e5c",
        "icon": "#96958e",
        "title": "#eeece3",
        "description": "#96958e",
        "edit": {
          "addedBackground": "#66800B25",
          "removedBackground": "#AF302925",
          "lineNumber": "#96958e"
        }
      }
    }
  },
  {
    "id": "github-light",
    "name": "GitHub",
    "variant": "light",
    "description": "GitHub",
    "colors": {
      "primary": {
        "base": "#0f69d8",
        "hover": "#0e61c7",
        "active": "#0d58b5",
        "muted": "#0f69d880"
      },
      "surface": {
        "background": "#ffffff",
        "foreground": "#2e3135",
        "muted": "#fafaf9",
        "mutedForeground": "#5c646e",
        "elevated": "#f5f5f4",
        "overlay": "#00000066",
        "subtle": "#f9f9f9"
      },
      "interactive": {
        "border": "#00000013",
        "selection": "#e7e7e6",
        "borderHover": "#0000002e",
        "borderFocus": "#a9cbfd",
        "focus": "#a9cbfd",
        "focusRing": "#a9cbfd",
        "cursor": "#1e2329",
        "hover": "#0000000a",
        "active": "#00000014"
      },
      "status": {
        "error": "#8f0617",
        "errorBackground": "#8f06171f",
        "errorBorder": "#8f061759",
        "warning": "#664407",
        "warningBackground": "#6644071f",
        "warningBorder": "#66440759",
        "success": "#105122",
        "successBackground": "#1051221f",
        "successBorder": "#10512259",
        "info": "#09448f",
        "infoBackground": "#09448f1f",
        "infoBorder": "#09448f59"
      },
      "syntax": {
        "base": {
          "background": "#fcfcfc",
          "comment": "#57606a",
          "keyword": "#cf222e",
          "string": "#0969da",
          "number": "#1b7c83",
          "function": "#8250df",
          "variable": "#bc4c00",
          "type": "#bc4c00",
          "operator": "#cf222e"
        },
        "tokens": {
          "variableProperty": "#1b7c83",
          "parameter": "#bc4c00",
          "boolean": "#1b7c83",
          "punctuation": "#24292f",
          "stringEscape": "#1b7c83",
          "tag": "#0969da",
          "regex": "#1e2329"
        },
        "highlights": {
          "diffAdded": "#396e42",
          "diffAddedBackground": "#e3fae5",
          "diffRemoved": "#ab272b",
          "diffRemovedBackground": "#ffeeec",
          "diffModified": "#785105",
          "diffModifiedBackground": "#7851051f",
          "lineNumber": "#57606a",
          "lineNumberActive": "#0e1319"
        }
      },
      "pr": {
        "blocked": "#a65b25",
        "merged": "#8255b0"
      },
      "chat": {
        "background": "#ffffff",
        "userMessageBackground": "#edf2f9",
        "divider": "#0000001a"
      },
      "markdown": {
        "link": "#0f69d8",
        "linkHover": "#0e61c7",
        "inlineCode": "#bc3887",
        "inlineCodeBackground": "#f9f9f9",
        "blockquote": "#5c646e",
        "blockquoteBorder": "#0000001a",
        "listMarker": "#0f69d899",
        "italic": "#2e3135",
        "hr": "#00000013"
      },
      "tools": {
        "border": "#00000013",
        "icon": "#5c646e",
        "title": "#2e3135",
        "description": "#5c646e",
        "edit": {
          "addedBackground": "#e3fae5",
          "removedBackground": "#ffeeec",
          "modifiedBackground": "#7851051f",
          "lineNumber": "#57606a"
        }
      }
    }
  },
  {
    "id": "github-dark",
    "name": "GitHub",
    "variant": "dark",
    "description": "GitHub",
    "colors": {
      "primary": {
        "base": "#58a6ff",
        "hover": "#65adff",
        "active": "#73b4ff",
        "muted": "#58a6ff80"
      },
      "surface": {
        "background": "#0a0e14",
        "foreground": "#e5e6e8",
        "muted": "#05070c",
        "mutedForeground": "#7d848e",
        "elevated": "#13171e",
        "subtle": "#10141a"
      },
      "interactive": {
        "border": "#ffffff0d",
        "selection": "#373d44d8",
        "borderHover": "#ffffff33",
        "borderFocus": "#a3cdfe",
        "focus": "#a3cdfe",
        "focusRing": "#a3cdfe",
        "cursor": "#ccd4dc",
        "hover": "#ffffff0f",
        "active": "#ffffff15"
      },
      "status": {
        "error": "#f85149",
        "errorBackground": "#f8514929",
        "errorBorder": "#f8514973",
        "warning": "#e3b341",
        "warningBackground": "#e3b34129",
        "warningBorder": "#e3b34173",
        "success": "#3fb950",
        "successBackground": "#3fb95029",
        "successBorder": "#3fb95073",
        "info": "#83afe0",
        "infoBackground": "#83afe029",
        "infoBorder": "#83afe073"
      },
      "syntax": {
        "base": {
          "background": "#070b11",
          "comment": "#8b949e",
          "keyword": "#ff7b72",
          "string": "#39c5cf",
          "number": "#58a6ff",
          "function": "#bc8cff",
          "variable": "#d29922",
          "type": "#d29922",
          "operator": "#ff7b72"
        },
        "tokens": {
          "variableProperty": "#39c5cf",
          "parameter": "#d29922",
          "boolean": "#58a6ff",
          "punctuation": "#c9d1d9",
          "stringEscape": "#58a6ff",
          "tag": "#39c5cf",
          "regex": "#ccd4dc"
        },
        "highlights": {
          "diffAdded": "#6af679",
          "diffAddedBackground": "#011403",
          "diffRemoved": "#fec3bb",
          "diffRemovedBackground": "#240202",
          "diffModified": "#fdda8e",
          "diffModifiedBackground": "#fdda8e29",
          "lineNumber": "#8b949e",
          "lineNumberActive": "#fafbfc"
        }
      },
      "pr": {
        "blocked": "#d99464",
        "merged": "#b79bd9"
      },
      "chat": {
        "background": "#0a0e14",
        "userMessageBackground": "#101b2b",
        "divider": "#ffffff19"
      },
      "markdown": {
        "link": "#58a6ff",
        "linkHover": "#65adff",
        "inlineCode": "#ff7b72",
        "inlineCodeBackground": "#10141a",
        "blockquote": "#88909a",
        "blockquoteBorder": "#ffffff19",
        "listMarker": "#58a6ff99",
        "italic": "#e5e6e8",
        "hr": "#ffffff0d"
      },
      "tools": {
        "border": "#ffffff0f",
        "icon": "#88909a",
        "title": "#e5e6e8",
        "description": "#88909a",
        "edit": {
          "addedBackground": "#011403",
          "removedBackground": "#240202",
          "modifiedBackground": "#fdda8e29",
          "lineNumber": "#8b949e"
        }
      }
    }
  },
  {
    "id": "catppuccin-light",
    "name": "Catppuccin",
    "variant": "light",
    "description": "Catppuccin",
    "colors": {
      "primary": {
        "base": "#7130c7",
        "hover": "#6e32bf",
        "active": "#6b35b8",
        "muted": "#7130c780"
      },
      "surface": {
        "background": "#eff1f5",
        "foreground": "#4c4f69",
        "muted": "#e9ebef",
        "mutedForeground": "#616274",
        "elevated": "#e5e7eb",
        "overlay": "#39393420",
        "subtle": "#e6e9ef"
      },
      "interactive": {
        "border": "#66677023",
        "selection": "#ccd0da",
        "borderHover": "#66677026",
        "borderFocus": "#8839ef",
        "focus": "#8839ef",
        "focusRing": "#8839ef",
        "cursor": "#dc8a78",
        "hover": "#0000000a",
        "active": "#00000014"
      },
      "status": {
        "error": "#cb0f37",
        "errorBackground": "#cb0f371f",
        "errorBorder": "#cb0f3759",
        "warning": "#af4508",
        "warningBackground": "#af45081f",
        "warningBorder": "#af450859",
        "success": "#2f7520",
        "successBackground": "#2f75201f",
        "successBorder": "#2f752059",
        "info": "#1850c1",
        "infoBackground": "#1850c11f",
        "infoBorder": "#1850c159"
      },
      "syntax": {
        "base": {
          "background": "#eceef2",
          "comment": "#7c7f93",
          "keyword": "#8839ef",
          "string": "#40a02b",
          "number": "#fe640b",
          "function": "#1e66f5",
          "variable": "#4c4f69",
          "type": "#df8e1d",
          "operator": "#179299"
        },
        "tokens": {
          "stringEscape": "#ea76cb",
          "keywordImport": "#8839ef",
          "variableProperty": "#df8e1d",
          "parameter": "#e64553",
          "boolean": "#fe640b",
          "constant": "#179299",
          "tag": "#1e66f5"
        },
        "highlights": {
          "diffAdded": "#40a02b",
          "diffAddedBackground": "#40a02b26",
          "diffRemoved": "#d20f39",
          "diffRemovedBackground": "#d20f3926",
          "diffModified": "#df8e1d",
          "diffModifiedBackground": "#df8e1d1f"
        }
      },
      "pr": {
        "merged": "#8839ef"
      },
      "chat": {
        "background": "#eff1f5",
        "userMessageBackground": "#e2e0f1",
        "divider": "#66677026"
      },
      "markdown": {
        "link": "#1d62ed",
        "linkHover": "#0374a2",
        "inlineCode": "#4c4f69",
        "inlineCodeBackground": "#eceef2",
        "blockquote": "#4c4f69",
        "blockquoteBorder": "#dce0e8",
        "listMarker": "#7130c799",
        "italic": "#4c4f69"
      },
      "tools": {
        "border": "#66677023",
        "icon": "#616274",
        "title": "#4c4f69",
        "description": "#616274",
        "edit": {
          "addedBackground": "#40a02b26",
          "removedBackground": "#d20f3926",
          "modifiedBackground": "#df8e1d1f",
          "lineNumber": "#616274"
        }
      }
    }
  },
  {
    "id": "catppuccin-dark",
    "name": "Catppuccin",
    "variant": "dark",
    "description": "Catppuccin",
    "colors": {
      "primary": {
        "base": "#cba6f7",
        "foreground": "#11111b",
        "hover": "#dec7fa",
        "active": "#dec7fa",
        "muted": "#cba6f780"
      },
      "surface": {
        "background": "#1e1e2e",
        "foreground": "#cdd6f4",
        "muted": "#181825",
        "mutedForeground": "#a6adc8",
        "elevated": "#181825"
      },
      "interactive": {
        "border": "#7f849c19",
        "selection": "#313244",
        "borderHover": "#7f849c1d",
        "focusRing": "#cba6f7",
        "cursor": "#f5e0dc",
        "hover": "#cdd6f412",
        "active": "#cdd6f41f"
      },
      "status": {
        "error": "#f38ba8",
        "errorBackground": "#f38ba829",
        "errorBorder": "#f38ba873",
        "warning": "#fab387",
        "warningBackground": "#fab38729",
        "warningBorder": "#fab38773",
        "success": "#a6e3a1",
        "successBackground": "#a6e3a129",
        "successBorder": "#a6e3a173",
        "info": "#89b4fa",
        "infoBackground": "#89b4fa29",
        "infoBorder": "#89b4fa73"
      },
      "syntax": {
        "base": {
          "background": "#1e1e2e",
          "comment": "#9399b2",
          "keyword": "#cba6f7",
          "string": "#a6e3a1",
          "number": "#fab387",
          "function": "#89b4fa",
          "variable": "#cdd6f4",
          "type": "#f9e2af",
          "operator": "#94e2d5"
        },
        "tokens": {
          "stringEscape": "#f5c2e7",
          "keywordImport": "#cba6f7",
          "variableProperty": "#f9e2af",
          "parameter": "#eba0ac",
          "boolean": "#fab387",
          "constant": "#94e2d5",
          "tag": "#89b4fa"
        },
        "highlights": {
          "lineNumber": "#7f849c",
          "lineNumberActive": "#cba6f7",
          "diffAdded": "#a6e3a1",
          "diffAddedBackground": "#a6e3a126",
          "diffRemoved": "#f38ba8",
          "diffRemovedBackground": "#f38ba826",
          "diffModified": "#f9e2af",
          "diffModifiedBackground": "#f9e2af29"
        }
      },
      "pr": {
        "merged": "#cba6f7"
      },
      "chat": {
        "background": "#1e1e2e",
        "userMessageBackground": "#181825",
        "divider": "#7f849c1d"
      },
      "markdown": {
        "link": "#89b4fa",
        "linkHover": "#89dceb",
        "inlineCode": "#cdd6f4",
        "inlineCodeBackground": "#313244",
        "blockquote": "#cdd6f4",
        "blockquoteBorder": "#11111b",
        "listMarker": "#cba6f799",
        "bold": "#cdd6f4",
        "italic": "#cdd6f4"
      },
      "tools": {
        "border": "#7f849c1d",
        "icon": "#9399b2",
        "title": "#cdd6f4",
        "description": "#a6adc8",
        "edit": {
          "addedBackground": "#a6e3a126",
          "removedBackground": "#f38ba826",
          "modifiedBackground": "#f9e2af29",
          "lineNumber": "#7f849c"
        }
      }
    }
  },
  {
    "id": "vercel-light",
    "name": "Vercel",
    "variant": "light",
    "description": "Vercel",
    "colors": {
      "primary": {
        "base": "#0769e1",
        "hover": "#0661cf",
        "active": "#0658bd",
        "muted": "#0769e180"
      },
      "surface": {
        "background": "#ffffff",
        "foreground": "#313131",
        "muted": "#f9f9f9",
        "mutedForeground": "#666666",
        "elevated": "#f4f4f4",
        "overlay": "#00000066"
      },
      "interactive": {
        "border": "#00000013",
        "selection": "#e4e4e4",
        "borderHover": "#0000002e",
        "borderFocus": "#a9cbfd",
        "focus": "#a9cbfd",
        "focusRing": "#a9cbfd",
        "cursor": "#161616",
        "hover": "#0000000a",
        "active": "#00000014"
      },
      "status": {
        "error": "#a10725",
        "errorBackground": "#a107251f",
        "errorBorder": "#a1072559",
        "warning": "#a35d02",
        "warningBackground": "#a35d021f",
        "warningBorder": "#a35d0259",
        "success": "#14621b",
        "successBackground": "#14621b1f",
        "successBorder": "#14621b59",
        "info": "#0a4ca2",
        "infoBackground": "#0a4ca21f",
        "infoBorder": "#0a4ca259"
      },
      "syntax": {
        "base": {
          "background": "#fcfcfc",
          "comment": "#888888",
          "keyword": "#E93D82",
          "string": "#46A758",
          "number": "#FFB224",
          "function": "#8E4EC6",
          "variable": "#0070F3",
          "type": "#12A594",
          "operator": "#E93D82"
        },
        "tokens": {
          "variableProperty": "#12A594",
          "parameter": "#0070F3",
          "boolean": "#FFB224",
          "punctuation": "#171717",
          "stringEscape": "#FFB224",
          "tag": "#46A758",
          "regex": "#161616"
        },
        "highlights": {
          "diffAdded": "#0a752b",
          "diffAddedBackground": "#d8fedc",
          "diffRemoved": "#b11829",
          "diffRemovedBackground": "#ffeeed",
          "diffModified": "#FF8C00",
          "diffModifiedBackground": "#ff8c001f",
          "lineNumberActive": "#070707"
        }
      },
      "pr": {
        "blocked": "#a65b25",
        "merged": "#8255b0"
      },
      "chat": {
        "background": "#ffffff",
        "userMessageBackground": "#ecf2f9",
        "divider": "#0000001a"
      },
      "markdown": {
        "link": "#0768de",
        "linkHover": "#0661cf",
        "inlineCode": "#337b41",
        "inlineCodeBackground": "#f9f9f9",
        "blockquote": "#666666",
        "blockquoteBorder": "#0000001a",
        "listMarker": "#0769e199",
        "italic": "#313131",
        "hr": "#00000013"
      },
      "tools": {
        "border": "#00000013",
        "icon": "#666666",
        "title": "#313131",
        "description": "#666666",
        "edit": {
          "addedBackground": "#d8fedc",
          "removedBackground": "#ffeeed",
          "modifiedBackground": "#ff8c001f",
          "lineNumber": "#666666"
        }
      }
    }
  },
  {
    "id": "tokyonight-dark",
    "name": "Tokyonight",
    "variant": "dark",
    "description": "Tokyonight",
    "colors": {
      "primary": {
        "base": "#7aa2f7",
        "hover": "#85a9f8",
        "active": "#8fb1f8",
        "muted": "#7aa2f780"
      },
      "surface": {
        "background": "#13141e",
        "foreground": "#eaebf2",
        "muted": "#0f0f18",
        "mutedForeground": "#8187a8",
        "elevated": "#1b1d28",
        "subtle": "#191a24"
      },
      "interactive": {
        "border": "#ffffff0c",
        "selection": "#3d4053d5",
        "borderHover": "#ffffff33",
        "borderFocus": "#afc9fe",
        "focus": "#afc9fe",
        "focusRing": "#afc9fe",
        "cursor": "#c4cefb",
        "hover": "#ffffff0f",
        "active": "#ffffff13"
      },
      "status": {
        "error": "#f7768e",
        "errorBackground": "#f7768e29",
        "errorBorder": "#f7768e73",
        "warning": "#e0af68",
        "warningBackground": "#e0af6829",
        "warningBorder": "#e0af6873",
        "success": "#9ece6a",
        "successBackground": "#9ece6a29",
        "successBorder": "#9ece6a73",
        "info": "#7dcfff",
        "infoBackground": "#7dcfff29",
        "infoBorder": "#7dcfff73"
      },
      "syntax": {
        "base": {
          "background": "#10111b",
          "comment": "#565f89",
          "keyword": "#bb9af7",
          "string": "#a8fc1c",
          "number": "#ff9e64",
          "function": "#7aa2f7",
          "variable": "#f9faff",
          "type": "#fdd8a5",
          "operator": "#a3abd2"
        },
        "tokens": {
          "variableProperty": "#7dcfff",
          "parameter": "#f9faff",
          "boolean": "#ff9e64",
          "punctuation": "#a3abd2",
          "stringEscape": "#ff9e64",
          "keywordImport": "#bb9af7",
          "tag": "#a8fc1c",
          "regex": "#c4cefb"
        },
        "highlights": {
          "diffAdded": "#5beaff",
          "diffAddedBackground": "#001215",
          "diffRemoved": "#fec3be",
          "diffRemovedBackground": "#240103",
          "diffModified": "#fdd8a5",
          "diffModifiedBackground": "#fdd8a529",
          "lineNumber": "#a3abd2",
          "lineNumberActive": "#f9faff"
        }
      },
      "pr": {
        "blocked": "#d99464",
        "merged": "#b79bd9"
      },
      "chat": {
        "background": "#13141e",
        "userMessageBackground": "#1a1f32",
        "divider": "#ffffff18"
      },
      "markdown": {
        "link": "#7aa2f7",
        "linkHover": "#85a9f8",
        "inlineCode": "#a8fc1c",
        "inlineCodeBackground": "#191a24",
        "blockquote": "#8b92b5",
        "blockquoteBorder": "#ffffff18",
        "listMarker": "#7aa2f799",
        "italic": "#eaebf2",
        "hr": "#ffffff0c"
      },
      "tools": {
        "border": "#ffffff0e",
        "icon": "#8b92b5",
        "title": "#eaebf2",
        "description": "#8b92b5",
        "edit": {
          "addedBackground": "#001215",
          "removedBackground": "#240103",
          "modifiedBackground": "#fdd8a529",
          "lineNumber": "#a3abd2"
        }
      }
    }
  }
];

export const DEFAULT_LIGHT_THEME_ID = 'jetbrains-light';
export const DEFAULT_DARK_THEME_ID = 'openchamber-dark';

export function getThemePreset(id: string, variant: 'light' | 'dark'): OpenChamberThemePreset {
  const exact = OPENCHAMBER_THEMES.find((t) => t.id === id);
  if (exact) return exact;
  const fallbackId = variant === 'dark' ? DEFAULT_DARK_THEME_ID : DEFAULT_LIGHT_THEME_ID;
  return OPENCHAMBER_THEMES.find((t) => t.id === fallbackId) || OPENCHAMBER_THEMES[0];
}
