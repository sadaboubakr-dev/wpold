sed -i -e '/if (response.status === 401) {/i\
      if (response.status === 403) {\
        const cloned = response.clone();\
        cloned.json().then(data => {\
           if (data?.upgradeRequired) {\
              window.dispatchEvent(new CustomEvent("upgrade-required", { detail: data.error }));\
           }\
        }).catch(() => {});\
      }\
' src/App.tsx
