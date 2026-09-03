sed -i -e '/const handleCreateCompany =/,/return false;/c\
  const handleCreateCompany = async (data: any): Promise<{success: boolean; error?: string}> => {\
    try {\
      const response = await fetchWithAuth("/api/companies", {\
        method: "POST",\
        headers: { "Content-Type": "application/json" },\
        body: JSON.stringify(data)\
      });\
      if (response.ok) {\
        const resData = await parseJsonSafe<DatabaseState>(response);\
        if (resData) {\
          setDb(prev => prev ? { ...prev, ...resData, noCompany: false } : resData);\
          return { success: true };\
        }\
      } else {\
        const errData = await response.json().catch(() => null);\
        return { success: false, error: errData?.error || "Erreur serveur" };\
      }\
    } catch (err: any) {\
      return { success: false, error: err.message || "Erreur réseau" };\
    }\
    return { success: false, error: "Erreur inconnue" };\
  };' src/App.tsx
