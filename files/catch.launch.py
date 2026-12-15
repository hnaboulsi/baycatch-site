"""Start the whole catch pipeline: one camera_node per camera, the catcher, and MoveIt.

    ros2 launch bag_catcher catch.launch.py config_dir:=$PWD/src/bag_catcher/config
    ... execute:=true            really move the arm (default: dry run, prints moves)
    ... allow_late:=true         move even when the arm can't make it in time (slow tests)
    ... moveit:=false            MoveIt is already running in another terminal
    ... cameras:=false           no camera nodes (pixels come from fake_toss instead)
    ... show_points:=true        print the bag's 3D position once a second (camera check)

The robot connection (ros2 run ur7e_utils enable_comms) is not started here: run it first in its own terminal.
"""
import os

import yaml
from ament_index_python.packages import get_package_share_directory
from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, IncludeLaunchDescription, OpaqueFunction
from launch.launch_description_sources import PythonLaunchDescriptionSource
from launch.substitutions import LaunchConfiguration
from launch_ros.actions import Node


def nodes(context):
    def arg(name):
        return LaunchConfiguration(name).perform(context)
    config_dir = os.path.abspath(arg('config_dir'))
    path = os.path.join(config_dir, 'catch.yaml')
    if not os.path.exists(path):
        raise SystemExit(f'missing {path}: pass config_dir:=<repo>/src/bag_catcher/config')
    with open(path) as f:
        cfg = yaml.safe_load(f)
    log = arg('log') or os.path.join(config_dir, '..', 'trials.csv')
    actions = [Node(package='bag_catcher', executable='catcher_node', output='screen', emulate_tty=True,
                    parameters=[{'config_dir': config_dir, 'log': log,
                                 'execute': arg('execute') == 'true',
                                 'allow_late': arg('allow_late') == 'true',
                                 'show_points': arg('show_points') == 'true'}])]
    if arg('cameras') == 'true':
        for camera in cfg['cameras']:
            actions.append(Node(package='bag_catcher', executable='camera_node',
                                name=f"camera_{camera['name']}", output='screen', emulate_tty=True,
                                parameters=[{'config_dir': config_dir,
                                             'camera_name': camera['name']}]))
    if arg('moveit') == 'true':
        moveit = os.path.join(get_package_share_directory('ur_moveit_config'),
                              'launch', 'ur_moveit.launch.py')
        actions.append(IncludeLaunchDescription(
            PythonLaunchDescriptionSource(moveit),
            launch_arguments={'ur_type': 'ur7e', 'launch_rviz': 'false'}.items()))
    return actions


def generate_launch_description():
    return LaunchDescription([
        DeclareLaunchArgument('config_dir', description='the src/bag_catcher/config folder'),
        DeclareLaunchArgument('execute', default_value='false'),
        DeclareLaunchArgument('allow_late', default_value='false'),
        DeclareLaunchArgument('moveit', default_value='true'),
        DeclareLaunchArgument('cameras', default_value='true'),
        DeclareLaunchArgument('log', default_value=''),
        DeclareLaunchArgument('show_points', default_value='false'),
        OpaqueFunction(function=nodes),
    ])
