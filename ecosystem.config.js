module.exports = {
  apps: [
    {
      name: "lifeos",
      script: "python",
      args: "-m uvicorn backend.main:app --host 0.0.0.0 --port 3002",
      interpreter: "none",
      cwd: "C:\\Users\\Alejo\\lifeos",
      env: {
        PORT: "3002",
        PUSH_HOUR: "21",
        PYTHONPATH: "C:\\Users\\Alejo\\lifeos",
      },
      watch: false,
      autorestart: true,
      max_restarts: 10,
      restart_delay: 3000,
      error_file: "C:\\Users\\Alejo\\lifeos\\logs\\err.log",
      out_file: "C:\\Users\\Alejo\\lifeos\\logs\\out.log",
    },
  ],
};
