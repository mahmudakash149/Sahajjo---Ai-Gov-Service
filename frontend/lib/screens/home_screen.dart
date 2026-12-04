import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import 'admin_records_screen.dart';
import 'ask_question_screen.dart';
import 'catalog_screen.dart';
import 'personal_plan_screen.dart';
import 'profile_screen.dart';
import 'request_input_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _currentIndex = 0;

  Future<void> _confirmDelete(BuildContext context) async {
    final auth = context.read<AuthProvider>();
    final s = auth.s;
    final messenger = ScaffoldMessenger.of(context);
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(s.deleteAccount),
        content: Text(s.deleteConfirm),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(s.cancel)),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: Text(s.delete)),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await auth.deleteAccount();
    } on ApiException catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(e.message == 'network' ? s.networkError : e.message)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final s = auth.s;
    final name = auth.user?['fullName'] ?? '';

    final pages = [
      const RequestInputScreen(),
      AskQuestionScreen(
        onOpenCatalog: () => setState(() => _currentIndex = 2),
      ),
      const CatalogScreen(),
      const PersonalPlanScreen(),
      if (auth.isAdmin) const AdminRecordsScreen(),
    ];
    final safeIndex = _currentIndex >= pages.length ? 0 : _currentIndex;

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              s.appName,
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
            ),
            if (name.isNotEmpty)
              Text(
                '${s.welcome}, $name',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.normal,
                  color: Colors.grey.shade600,
                ),
              ),
          ],
        ),
        actions: [
          // Quick Language switcher button
          TextButton.icon(
            style: TextButton.styleFrom(
              foregroundColor: const Color(0xFF006A4E),
              padding: const EdgeInsets.symmetric(horizontal: 8),
            ),
            onPressed: () {
              auth.setLanguage(auth.lang == 'bn' ? 'en' : 'bn');
            },
            icon: const Icon(Icons.language, size: 18),
            label: Text(
              auth.lang == 'bn' ? 'English' : 'বাংলা',
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
            ),
          ),
          IconButton(
            icon: const Icon(Icons.account_circle_outlined, color: Color(0xFF006A4E)),
            tooltip: s.myProfile,
            onPressed: () {
              Navigator.push(context, MaterialPageRoute(builder: (_) => const ProfileScreen()));
            },
          ),
          PopupMenuButton<String>(
            icon: const Icon(Icons.more_vert),
            onSelected: (v) {
              if (v == 'profile') {
                Navigator.push(context, MaterialPageRoute(builder: (_) => const ProfileScreen()));
              }
              if (v == 'delete') _confirmDelete(context);
              if (v == 'logout') auth.logout();
            },
            itemBuilder: (_) => [
              PopupMenuItem(value: 'profile', child: Text(s.myProfile)),
              PopupMenuItem(value: 'delete', child: Text(s.deleteAccount)),
              PopupMenuItem(value: 'logout', child: Text(s.logout)),
            ],
          ),
        ],
      ),
      body: IndexedStack(
        index: safeIndex,
        children: pages,
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: safeIndex,
        onDestinationSelected: (idx) => setState(() => _currentIndex = idx),
        indicatorColor: const Color(0xFF006A4E).withValues(alpha: 0.15),
        destinations: [
          NavigationDestination(
            icon: const Icon(Icons.support_agent_outlined),
            selectedIcon: const Icon(Icons.support_agent, color: Color(0xFF006A4E)),
            label: s.tabRequest,
          ),
          NavigationDestination(
            icon: const Icon(Icons.verified_user_outlined),
            selectedIcon: const Icon(Icons.verified_user, color: Color(0xFF006A4E)),
            label: s.tabAskQa,
          ),
          NavigationDestination(
            icon: const Icon(Icons.grid_view_outlined),
            selectedIcon: const Icon(Icons.grid_view_rounded, color: Color(0xFF006A4E)),
            label: s.tabCatalog,
          ),
          NavigationDestination(
            icon: const Icon(Icons.checklist_rtl_outlined),
            selectedIcon: const Icon(Icons.checklist_rtl, color: Color(0xFF006A4E)),
            label: s.tabMyPlan,
          ),
          if (auth.isAdmin)
            NavigationDestination(
              icon: const Icon(Icons.admin_panel_settings_outlined),
              selectedIcon: const Icon(Icons.admin_panel_settings, color: Color(0xFF006A4E)),
              label: s.tabAdmin,
            ),
        ],
      ),
    );
  }
}
