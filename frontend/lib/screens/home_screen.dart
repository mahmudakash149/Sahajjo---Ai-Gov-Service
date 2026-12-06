import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../theme/gov_theme.dart';
import '../widgets/sahajjo_logo.dart';
import 'admin_records_screen.dart';
import 'ask_question_screen.dart';
import 'catalog_screen.dart';
import 'personal_plan_screen.dart';
import 'profile_screen.dart';
import 'request_input_screen.dart';

class _NavItemData {
  final String label;
  final IconData icon;
  final IconData selectedIcon;

  const _NavItemData({
    required this.label,
    required this.icon,
    required this.selectedIcon,
  });
}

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

  Widget _buildLanguagePill(AuthProvider auth) {
    return InkWell(
      borderRadius: BorderRadius.circular(20),
      onTap: () => auth.setLanguage(auth.lang == 'bn' ? 'en' : 'bn'),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
        decoration: BoxDecoration(
          color: GovTheme.accentMint,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: GovTheme.primary.withValues(alpha: 0.22)),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.language, size: 15, color: GovTheme.primary),
            const SizedBox(width: 5),
            Text(
              auth.lang == 'bn' ? 'English' : 'বাংলা',
              style: const TextStyle(
                fontWeight: FontWeight.w700,
                fontSize: 12,
                color: GovTheme.primary,
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _initials(String name) {
    final parts = name.trim().split(RegExp(r'\s+')).where((e) => e.isNotEmpty).toList();
    if (parts.isEmpty) return 'U';
    if (parts.length == 1) return parts.first[0].toUpperCase();
    return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final s = auth.s;
    final name = (auth.user?['fullName'] ?? '').toString();
    final isBn = auth.lang == 'bn';
    final isDesktop = MediaQuery.of(context).size.width >= 900;

    final pages = auth.isAdmin
        ? <Widget>[const AdminRecordsScreen()]
        : <Widget>[
            const RequestInputScreen(),
            AskQuestionScreen(
              onOpenCatalog: () => setState(() => _currentIndex = 2),
            ),
            const CatalogScreen(),
            const PersonalPlanScreen(),
          ];

    final navItems = auth.isAdmin
        ? <_NavItemData>[
            _NavItemData(
              label: s.tabAdmin,
              icon: Icons.admin_panel_settings_outlined,
              selectedIcon: Icons.admin_panel_settings,
            ),
          ]
        : <_NavItemData>[
            _NavItemData(
              label: s.tabRequest,
              icon: Icons.support_agent_outlined,
              selectedIcon: Icons.support_agent,
            ),
            _NavItemData(
              label: s.tabAskQa,
              icon: Icons.verified_user_outlined,
              selectedIcon: Icons.verified_user,
            ),
            _NavItemData(
              label: s.tabCatalog,
              icon: Icons.grid_view_outlined,
              selectedIcon: Icons.grid_view_rounded,
            ),
            _NavItemData(
              label: s.tabMyPlan,
              icon: Icons.checklist_rtl_outlined,
              selectedIcon: Icons.checklist_rtl,
            ),
          ];

    final safeIndex = _currentIndex >= pages.length ? 0 : _currentIndex;

    if (isDesktop) {
      return Scaffold(
        backgroundColor: GovTheme.background,
        body: Row(
          children: [
            // Persistent GovTech Sidebar
            Container(
              width: 256,
              decoration: const BoxDecoration(
                color: GovTheme.surface,
                border: Border(right: BorderSide(color: GovTheme.border)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Brand Header
                  Padding(
                    padding: const EdgeInsets.fromLTRB(18, 20, 18, 16),
                    child: Row(
                      children: [
                        const SahajjoLogo(
                          size: 38,
                          strokeColor: Colors.white,
                          backgroundColor: GovTheme.primary,
                          borderRadius: 10,
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                s.appName,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 17,
                                  color: GovTheme.textPrimary,
                                  letterSpacing: -0.2,
                                ),
                              ),
                              Text(
                                isBn ? 'নাগরিক সেবা পোর্টাল' : 'GovTech Citizen Portal',
                                style: const TextStyle(
                                  fontSize: 11,
                                  color: GovTheme.textSecondary,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Divider(height: 1, color: GovTheme.border),
                  const SizedBox(height: 12),

                  // Sidebar Nav Items
                  Expanded(
                    child: ListView.separated(
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      itemCount: navItems.length,
                      separatorBuilder: (_, __) => const SizedBox(height: 4),
                      itemBuilder: (_, idx) {
                        final item = navItems[idx];
                        final selected = idx == safeIndex;
                        return InkWell(
                          borderRadius: BorderRadius.circular(10),
                          onTap: () => setState(() => _currentIndex = idx),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
                            decoration: BoxDecoration(
                              color: selected ? GovTheme.accentMint : Colors.transparent,
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Row(
                              children: [
                                Icon(
                                  selected ? item.selectedIcon : item.icon,
                                  size: 20,
                                  color: selected ? GovTheme.primary : GovTheme.textSecondary,
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Text(
                                    item.label,
                                    style: TextStyle(
                                      fontSize: 13.5,
                                      fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                                      color: selected ? GovTheme.primary : GovTheme.textPrimary,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                  ),

                  // Sidebar User Footer
                  const Divider(height: 1, color: GovTheme.border),
                  Padding(
                    padding: const EdgeInsets.all(12),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(12),
                      onTap: () {
                        Navigator.push(context, MaterialPageRoute(builder: (_) => const ProfileScreen()));
                      },
                      child: Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: GovTheme.background,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: GovTheme.border),
                        ),
                        child: Row(
                          children: [
                            CircleAvatar(
                              radius: 17,
                              backgroundColor: GovTheme.accentMint,
                              child: Text(
                                _initials(name),
                                style: const TextStyle(
                                  color: GovTheme.primary,
                                  fontWeight: FontWeight.bold,
                                  fontSize: 12,
                                ),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    name.isNotEmpty ? name : s.myProfile,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w600,
                                      color: GovTheme.textPrimary,
                                    ),
                                  ),
                                  Text(
                                    s.myProfile,
                                    style: const TextStyle(fontSize: 11, color: GovTheme.textSecondary),
                                  ),
                                ],
                              ),
                            ),
                            IconButton(
                              tooltip: s.logout,
                              icon: const Icon(Icons.logout_rounded, size: 18, color: GovTheme.textSecondary),
                              onPressed: auth.logout,
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Main Workspace
            Expanded(
              child: Column(
                children: [
                  // Top Action Bar
                  Container(
                    height: 62,
                    padding: const EdgeInsets.symmetric(horizontal: 24),
                    decoration: const BoxDecoration(
                      color: GovTheme.surface,
                      border: Border(bottom: BorderSide(color: GovTheme.border)),
                    ),
                    child: Row(
                      children: [
                        Text(
                          navItems[safeIndex].label,
                          style: const TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.w700,
                            color: GovTheme.textPrimary,
                          ),
                        ),
                        const Spacer(),
                        _buildLanguagePill(auth),
                        const SizedBox(width: 10),
                        IconButton(
                          icon: const Icon(Icons.account_circle_outlined, color: GovTheme.primary),
                          tooltip: s.myProfile,
                          onPressed: () {
                            Navigator.push(context, MaterialPageRoute(builder: (_) => const ProfileScreen()));
                          },
                        ),
                        PopupMenuButton<String>(
                          icon: const Icon(Icons.more_vert, color: GovTheme.textSecondary),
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
                  ),

                  // Centered Content Area
                  Expanded(
                    child: Center(
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 1080),
                        child: IndexedStack(
                          index: safeIndex,
                          children: pages,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      );
    }

    // Mobile / Tablet Shell
    return Scaffold(
      appBar: AppBar(
        shape: const Border(bottom: BorderSide(color: GovTheme.border, width: 1)),
        title: Row(
          children: [
            const SahajjoLogo(
              size: 34,
              strokeColor: Colors.white,
              backgroundColor: GovTheme.primary,
              borderRadius: 10,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    s.appName,
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 17,
                      letterSpacing: -0.2,
                      color: GovTheme.textPrimary,
                    ),
                  ),
                  if (name.isNotEmpty)
                    Text(
                      '${s.welcome}, $name',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w500,
                        color: GovTheme.textSecondary,
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 4),
            child: _buildLanguagePill(auth),
          ),
          IconButton(
            icon: const Icon(Icons.account_circle_outlined, color: GovTheme.primary),
            tooltip: s.myProfile,
            onPressed: () {
              Navigator.push(context, MaterialPageRoute(builder: (_) => const ProfileScreen()));
            },
          ),
          PopupMenuButton<String>(
            icon: const Icon(Icons.more_vert, color: GovTheme.textSecondary),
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
      bottomNavigationBar: navItems.length >= 2
          ? Container(
              decoration: const BoxDecoration(
                border: Border(top: BorderSide(color: GovTheme.border, width: 1)),
              ),
              child: NavigationBar(
                selectedIndex: safeIndex,
                onDestinationSelected: (idx) => setState(() => _currentIndex = idx),
                destinations: navItems
                    .map(
                      (item) => NavigationDestination(
                        icon: Icon(item.icon),
                        selectedIcon: Icon(item.selectedIcon, color: GovTheme.primary),
                        label: item.label,
                      ),
                    )
                    .toList(),
              ),
            )
          : null,
    );
  }
}
