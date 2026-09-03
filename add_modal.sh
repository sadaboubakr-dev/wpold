sed -i -e '/<Dialog/i\
      <Dialog open={upgradeAlert.show} onClose={() => setUpgradeAlert({show: false, message: ""})}>\
        <DialogTitle sx={{ fontWeight: 800, color: "error.main" }}>\
          Mise à niveau requise\
        </DialogTitle>\
        <DialogContent>\
          <DialogContentText>\
            {upgradeAlert.message}\
          </DialogContentText>\
        </DialogContent>\
        <DialogActions>\
          <Button onClick={() => setUpgradeAlert({show: false, message: ""})} color="inherit">\
            Annuler\
          </Button>\
          <Button onClick={() => { setUpgradeAlert({show: false, message: ""}); setActiveTab("SUBSCRIPTION"); }} variant="contained" color="primary">\
            Voir les plans\
          </Button>\
        </DialogActions>\
      </Dialog>\
' src/App.tsx
