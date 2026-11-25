using System;
using System.Collections.Generic;
using System.Net;
using System.Text;

using System.Net.Http.Headers;
using System.Text.Json;
using IntelliGuard.WindowsAgent.Models;

namespace IntelliGuard.WindowsAgent.Services;

public class ApiClient
{
    private readonly HttpClient _httpClient;
    private readonly string _baseUrl;
    private readonly JsonSerializerOptions _jsonOptions;

    public bool IsAuthenticated => _httpClient.DefaultRequestHeaders.Authorization != null;

    public ApiClient(string baseUrl)
    {
        _baseUrl = baseUrl;
        _httpClient = new HttpClient();
        _jsonOptions = new JsonSerializerOptions
        {
            PropertyNameCaseInsensitive = true
        };
    }

    public async Task<bool> LoginAsync(string username, string password)
    {
        var loginData = new
        {
            username,
            password
        };

        var content = new StringContent(
            JsonSerializer.Serialize(loginData),
            Encoding.UTF8,
            "application/json"
        );

        var response = await _httpClient.PostAsync($"{_baseUrl}/api/auth/login", content);

        if (!response.IsSuccessStatusCode)
        {
            return false;
        }

        var json = await response.Content.ReadAsStringAsync();

        var loginResult = JsonSerializer.Deserialize<LoginResponse>(json, _jsonOptions);

        if (loginResult == null || string.IsNullOrWhiteSpace(loginResult.Token))
        {
            return false;
        }

        _httpClient.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", loginResult.Token);

        return true;
    }

    public async Task<HeartbeatResponse?> SendHeartbeatAsync(int agentId, string status, int batteryHealth)
    {
        var heartbeatData = new
        {
            status,
            batteryHealth
        };

        var content = new StringContent(
            JsonSerializer.Serialize(heartbeatData),
            Encoding.UTF8,
            "application/json"
        );

        var response = await _httpClient.PostAsync(
            $"{_baseUrl}/api/agents/{agentId}/heartbeat",
            content
        );

        if (!response.IsSuccessStatusCode)
        {
            if (response.StatusCode == HttpStatusCode.Unauthorized)
                _httpClient.DefaultRequestHeaders.Authorization = null;
            return null;
        }

        var json = await response.Content.ReadAsStringAsync();

        return JsonSerializer.Deserialize<HeartbeatResponse>(
            json,
            _jsonOptions
        );
    }

    public async Task<List<CommandDto>> GetCommandsAsync(int agentId)
    {
        var response = await _httpClient.GetAsync($"{_baseUrl}/api/agents/{agentId}/commands");

        if (!response.IsSuccessStatusCode)
        {
            if (response.StatusCode == HttpStatusCode.Unauthorized)
                _httpClient.DefaultRequestHeaders.Authorization = null;
            return new List<CommandDto>();
        }

        var json = await response.Content.ReadAsStringAsync();

        var commandsResponse = JsonSerializer.Deserialize<CommandsResponse>(json, _jsonOptions);

        return commandsResponse?.Commands ?? new List<CommandDto>();
    }

    public async Task<bool> CompleteCommandAsync(int agentId, int commandId, string result)
    {
        var requestBody = new
        {
            result
        };

        var content = new StringContent(
            JsonSerializer.Serialize(requestBody),
            Encoding.UTF8,
            "application/json"
        );

        var response = await _httpClient.PostAsync(
            $"{_baseUrl}/api/agents/{agentId}/commands/{commandId}/complete",
            content
        );

        if (response.StatusCode == HttpStatusCode.Unauthorized)
            _httpClient.DefaultRequestHeaders.Authorization = null;

        return response.IsSuccessStatusCode;
    }
}