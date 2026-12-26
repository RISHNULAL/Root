import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/root_theme.dart';
import '../../shared/components/location_picker.dart';
import '../../state/app_state.dart';

/// Dedicated Root Mobile authentication screen aligned with Root Web (`/#/login`, `/#/register`, OTP reset).
class AuthScreen extends StatefulWidget {
  final int initialTab; // 0 = Sign In, 1 = Sign Up, 2 = Forgot/Reset Password
  final VoidCallback? onAuthenticated;

  const AuthScreen({
    super.key,
    this.initialTab = 0,
    this.onAuthenticated,
  });

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  late int _mode; // 0=login, 1=register, 2=forgot, 3=reset
  bool _busy = false;
  bool _obscure = true;
  String? _error;
  String? _info;

  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _pwCtrl = TextEditingController();
  final _otpCtrl = TextEditingController();
  final _newPwCtrl = TextEditingController();
  String _district = '';
  String _subDistrict = '';

  @override
  void initState() {
    super.initState();
    _mode = widget.initialTab;
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _pwCtrl.dispose();
    _otpCtrl.dispose();
    _newPwCtrl.dispose();
    super.dispose();
  }

  void _setMode(int next) {
    setState(() {
      _mode = next;
      _error = null;
      _info = null;
    });
  }

  Future<void> _handleLogin() async {
    final email = _emailCtrl.text.trim().toLowerCase();
    final pw = _pwCtrl.text;
    if (!email.contains('@')) {
      setState(() => _error = 'Enter a valid email address.');
      return;
    }
    if (pw.isEmpty) {
      setState(() => _error = 'Enter your password.');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await context.read<AppState>().login(email, pw);
      if (!mounted) return;
      if (widget.onAuthenticated != null) {
        widget.onAuthenticated!();
      } else if (Navigator.of(context).canPop()) {
        Navigator.of(context).pop(true);
      }
    } catch (e) {
      setState(() => _error = '$e');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _handleRegister() async {
    final name = _nameCtrl.text.trim();
    final email = _emailCtrl.text.trim().toLowerCase();
    final pw = _pwCtrl.text;
    if (name.isEmpty) {
      setState(() => _error = 'Enter your full name.');
      return;
    }
    if (_district.isEmpty || _subDistrict.isEmpty) {
      setState(() => _error = 'Select your district and panchayath.');
      return;
    }
    if (!email.contains('@')) {
      setState(() => _error = 'Enter a valid email address.');
      return;
    }
    if (pw.length < 6) {
      setState(() => _error = 'Password must be at least 6 characters.');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await context.read<AppState>().register({
        'name': name,
        'email': email,
        'password': pw,
        'district': _district,
        'subDistrict': _subDistrict,
        'panchayath': _subDistrict,
      });
      if (!mounted) return;
      if (widget.onAuthenticated != null) {
        widget.onAuthenticated!();
      } else if (Navigator.of(context).canPop()) {
        Navigator.of(context).pop(true);
      }
    } catch (e) {
      setState(() => _error = '$e');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _handleForgot() async {
    final email = _emailCtrl.text.trim().toLowerCase();
    if (!email.contains('@')) {
      setState(() => _error = 'Enter a valid email address.');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
      _info = null;
    });
    try {
      final res = await context.read<AppState>().forgotPassword(email);
      final devOtp = res['devOtp']?.toString();
      setState(() {
        _mode = 3;
        _info = devOtp != null && devOtp.isNotEmpty
            ? 'OTP sent (local dev code: $devOtp)'
            : 'If an account exists, a 6-digit OTP has been sent to $email.';
      });
    } catch (e) {
      setState(() => _error = '$e');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _handleReset() async {
    final email = _emailCtrl.text.trim().toLowerCase();
    final otp = _otpCtrl.text.trim().replaceAll(RegExp(r'\s+'), '');
    final nextPw = _newPwCtrl.text;
    if (!RegExp(r'^\d{6}$').hasMatch(otp)) {
      setState(() => _error = 'Enter the 6-digit OTP code.');
      return;
    }
    if (nextPw.length < 6) {
      setState(() => _error = 'New password must be at least 6 characters.');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await context.read<AppState>().resetPassword(
            email: email,
            otp: otp,
            newPassword: nextPw,
          );
      setState(() {
        _mode = 0;
        _pwCtrl.clear();
        _info = 'Password updated. Sign in with your new password.';
      });
    } catch (e) {
      setState(() => _error = '$e');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: RootColors.bg,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(22),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Center(
                        child: Image.asset(
                          'assets/root-logo.png',
                          height: 62,
                          errorBuilder: (_, _, _) => const Icon(
                            Icons.eco_rounded,
                            size: 48,
                            color: RootColors.green,
                          ),
                        ),
                      ),
                      const SizedBox(height: 10),
                      Text(
                        _mode == 1
                            ? 'Create your Root account'
                            : _mode == 2
                                ? 'Reset your password'
                                : _mode == 3
                                    ? 'Enter 6-digit OTP'
                                    : 'Welcome back',
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 21,
                          fontWeight: FontWeight.w800,
                          color: RootColors.ink,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        _mode == 1
                            ? 'One unified account to buy, sell, share updates, and chat in Kerala’s farming community.'
                            : 'Farmer & Krishi Bhavan Network',
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          color: RootColors.muted,
                          fontSize: 13,
                        ),
                      ),
                      const SizedBox(height: 16),
                      if (_mode == 0 || _mode == 1)
                        SegmentedButton<int>(
                          segments: const [
                            ButtonSegment(value: 0, label: Text('Sign In')),
                            ButtonSegment(value: 1, label: Text('Sign Up')),
                          ],
                          selected: {_mode},
                          onSelectionChanged: (s) => _setMode(s.first),
                        ),
                      if (_error != null) ...[
                        const SizedBox(height: 14),
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: RootColors.redSoft,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: const Color(0xFFF5C2C0)),
                          ),
                          child: Text(
                            _error!,
                            style: const TextStyle(
                              color: RootColors.red,
                              fontWeight: FontWeight.w600,
                              fontSize: 12.5,
                            ),
                          ),
                        ),
                      ],
                      if (_info != null) ...[
                        const SizedBox(height: 14),
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: RootColors.soft,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: RootColors.sage),
                          ),
                          child: Text(
                            _info!,
                            style: const TextStyle(
                              color: RootColors.greenDark,
                              fontWeight: FontWeight.w600,
                              fontSize: 12.5,
                            ),
                          ),
                        ),
                      ],
                      const SizedBox(height: 14),
                      if (_mode == 1) ...[
                        TextField(
                          controller: _nameCtrl,
                          textCapitalization: TextCapitalization.words,
                          decoration: const InputDecoration(labelText: 'Full Name *'),
                        ),
                        const SizedBox(height: 10),
                        KeralaLocationPicker(
                          district: _district,
                          subDistrict: _subDistrict,
                          onDistrictChanged: (v) => setState(() => _district = v),
                          onSubDistrictChanged: (v) =>
                              setState(() => _subDistrict = v),
                        ),
                        const SizedBox(height: 10),
                      ],
                      TextField(
                        controller: _emailCtrl,
                        keyboardType: TextInputType.emailAddress,
                        decoration: const InputDecoration(labelText: 'Email *'),
                      ),
                      if (_mode == 0 || _mode == 1) ...[
                        const SizedBox(height: 10),
                        TextField(
                          controller: _pwCtrl,
                          obscureText: _obscure,
                          decoration: InputDecoration(
                            labelText: _mode == 1
                                ? 'Password (min 6 chars) *'
                                : 'Password *',
                            suffixIcon: IconButton(
                              icon: Icon(_obscure
                                  ? Icons.visibility_outlined
                                  : Icons.visibility_off_outlined),
                              onPressed: () =>
                                  setState(() => _obscure = !_obscure),
                            ),
                          ),
                        ),
                      ],
                      if (_mode == 3) ...[
                        const SizedBox(height: 10),
                        TextField(
                          controller: _otpCtrl,
                          keyboardType: TextInputType.number,
                          maxLength: 6,
                          decoration: const InputDecoration(
                            labelText: '6-digit OTP Code *',
                            counterText: '',
                          ),
                        ),
                        const SizedBox(height: 10),
                        TextField(
                          controller: _newPwCtrl,
                          obscureText: _obscure,
                          decoration: InputDecoration(
                            labelText: 'New Password (min 6 chars) *',
                            suffixIcon: IconButton(
                              icon: Icon(_obscure
                                  ? Icons.visibility_outlined
                                  : Icons.visibility_off_outlined),
                              onPressed: () =>
                                  setState(() => _obscure = !_obscure),
                            ),
                          ),
                        ),
                      ],
                      const SizedBox(height: 16),
                      ElevatedButton(
                        onPressed: _busy
                            ? null
                            : _mode == 0
                                ? _handleLogin
                                : _mode == 1
                                    ? _handleRegister
                                    : _mode == 2
                                        ? _handleForgot
                                        : _handleReset,
                        child: Text(_busy
                            ? 'Please wait…'
                            : _mode == 0
                                ? 'Sign In'
                                : _mode == 1
                                    ? 'Create Account'
                                    : _mode == 2
                                        ? 'Send OTP'
                                        : 'Reset Password'),
                      ),
                      const SizedBox(height: 6),
                      if (_mode == 0)
                        TextButton(
                          onPressed: () => _setMode(2),
                          child: const Text('Forgot password?'),
                        )
                      else
                        TextButton(
                          onPressed: () => _setMode(0),
                          child: const Text('Back to Sign In'),
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
