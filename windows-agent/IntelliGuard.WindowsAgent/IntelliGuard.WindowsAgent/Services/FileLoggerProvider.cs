using System;
using System.IO;
using Microsoft.Extensions.Logging;

namespace IntelliGuard.WindowsAgent.Services;

internal sealed class FileLoggerProvider : ILoggerProvider
{
    private readonly string _logDir;
    private readonly object _sync = new();

    public FileLoggerProvider(string logDir)
    {
        _logDir = logDir;
        Directory.CreateDirectory(_logDir);
    }

    public ILogger CreateLogger(string categoryName) => new FileLogger(categoryName, this);

    internal void Write(LogLevel level, string category, string message, Exception? exception)
    {
        var line = $"{DateTime.UtcNow:yyyy-MM-dd HH:mm:ss.fff}Z [{level}] {category}: {message}";
        if (exception is not null)
            line += Environment.NewLine + exception;

        var path = Path.Combine(_logDir, $"agent-{DateTime.UtcNow:yyyyMMdd}.log");
        lock (_sync)
        {
            File.AppendAllText(path, line + Environment.NewLine);
        }
    }

    public void Dispose() { }

    private sealed class FileLogger(string category, FileLoggerProvider provider) : ILogger
    {
        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
        public bool IsEnabled(LogLevel logLevel) => logLevel >= LogLevel.Information;

        public void Log<TState>(
            LogLevel logLevel,
            EventId eventId,
            TState state,
            Exception? exception,
            Func<TState, Exception?, string> formatter)
        {
            if (!IsEnabled(logLevel))
                return;

            provider.Write(logLevel, category, formatter(state, exception), exception);
        }
    }
}
